import { useCallback, useEffect, useState } from 'react';
import { JOURNAL_DATA } from '../data/journalData.js';
import type { CompanionSaveState, NavTarget, PlayerNote, StatusDefinition } from '../types/journal';

const STORAGE_KEY = 'tainted-grail-companion-v1';

const DEFAULT_STATE: CompanionSaveState = {
  version: 2,
  current: null,
  history: [],
  checkedStatuses: {},
  customStatuses: [],
  notes: [],
  discoveredLocations: [],
};

function loadInitialState(): CompanionSaveState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<CompanionSaveState>;
    const history = Array.isArray(parsed.history) ? parsed.history.slice(-40) : [];
    let current = parsed.current !== undefined ? parsed.current : DEFAULT_STATE.current;

    if (
      parsed.version !== 2 &&
      history.length === 0 &&
      current?.kind === 'location' &&
      current.locationId === '101' &&
      current.sectionId === null
    ) {
      current = null;
    }

    return {
      version: 2,
      current,
      history,
      checkedStatuses: parsed.checkedStatuses || {},
      customStatuses: Array.isArray(parsed.customStatuses) ? parsed.customStatuses : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      discoveredLocations: Array.isArray(parsed.discoveredLocations)
        ? parsed.discoveredLocations
        : [],
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function useCompanionState() {
  const [state, setState] = useState<CompanionSaveState>(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues silently
    }
  }, [state]);

  const navigateTo = useCallback((next: NavTarget) => {
    setState((prev) => {
      const same =
        prev.current !== null &&
        prev.current.kind === next.kind &&
        (prev.current.kind === 'secret' && next.kind === 'secret'
          ? prev.current.secretId === next.secretId
          : prev.current.kind === 'location' && next.kind === 'location'
            ? prev.current.locationId === next.locationId && prev.current.sectionId === next.sectionId
            : false);
      if (same) return prev;

      const discovered =
        next.kind === 'location' && !prev.discoveredLocations.includes(next.locationId)
          ? [...prev.discoveredLocations, next.locationId]
          : prev.discoveredLocations;

      return {
        ...prev,
        current: next,
        history: prev.current ? [...prev.history.slice(-39), prev.current] : prev.history,
        discoveredLocations: discovered,
      };
    });
  }, []);

  const navigateBack = useCallback(() => {
    setState((prev) => {
      if (prev.history.length === 0) return prev;
      const next = prev.history[prev.history.length - 1];
      return {
        ...prev,
        current: next,
        history: prev.history.slice(0, -1),
      };
    });
  }, []);

  const finishExploration = useCallback(() => {
    setState((prev) => ({
      ...prev,
      current: null,
      history: prev.current ? [...prev.history.slice(-39), prev.current] : prev.history,
    }));
  }, []);

  const toggleStatusPart = useCallback((name: string, part: number) => {
    setState((prev) => {
      const existing = prev.checkedStatuses[name] || [];
      const has = existing.includes(part);
      const updated = has
        ? existing.filter((p) => p !== part)
        : [...existing, part].sort((a, b) => a - b);
      const nextChecked = { ...prev.checkedStatuses };
      if (updated.length === 0) {
        delete nextChecked[name];
      } else {
        nextChecked[name] = updated;
      }
      return { ...prev, checkedStatuses: nextChecked };
    });
  }, []);

  const setStatusParts = useCallback((name: string, parts: number[], add: boolean) => {
    setState((prev) => {
      const existing = prev.checkedStatuses[name] || [];
      const set = new Set(existing);
      for (const p of parts) {
        if (add) set.add(p);
        else set.delete(p);
      }
      const nextChecked = { ...prev.checkedStatuses };
      if (set.size === 0) {
        delete nextChecked[name];
      } else {
        nextChecked[name] = Array.from(set).sort((a, b) => a - b);
      }
      return { ...prev, checkedStatuses: nextChecked };
    });
  }, []);

  const addCustomStatus = useCallback((name: string, parts: number) => {
    const clean = name.trim();
    if (!clean) return;
    setState((prev) => {
      const existsOfficial = JOURNAL_DATA.statuses.some(
        (s) => s.name.toLowerCase() === clean.toLowerCase()
      );
      const existsCustom = prev.customStatuses.some(
        (s) => s.name.toLowerCase() === clean.toLowerCase()
      );
      if (existsOfficial || existsCustom) return prev;
      const newDef: StatusDefinition = { name: clean, parts: Math.max(1, Math.min(12, parts)) };
      return {
        ...prev,
        customStatuses: [...prev.customStatuses, newDef],
        checkedStatuses: { ...prev.checkedStatuses, [clean]: [1] },
      };
    });
  }, []);

  const upsertNote = useCallback((note: Omit<PlayerNote, 'updatedAt'>) => {
    setState((prev) => {
      const nextNote: PlayerNote = { ...note, updatedAt: Date.now() };
      const idx = prev.notes.findIndex((n) => n.id === note.id);
      const notes =
        idx >= 0
          ? prev.notes.map((n, i) => (i === idx ? nextNote : n))
          : [nextNote, ...prev.notes];
      return { ...prev, notes };
    });
  }, []);

  const deleteNote = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== id),
    }));
  }, []);

  const resetCampaign = useCallback(() => {
    setState(DEFAULT_STATE);
  }, []);

  const importSave = useCallback((rawJson: string): boolean => {
    try {
      const parsed = JSON.parse(rawJson) as Partial<CompanionSaveState>;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return false;
      const hasKnownShape =
        'current' in parsed ||
        Array.isArray(parsed.notes) ||
        (parsed.checkedStatuses !== undefined &&
          typeof parsed.checkedStatuses === 'object' &&
          parsed.checkedStatuses !== null);
      if (!hasKnownShape) return false;
      setState({
        version: 2,
        current: parsed.current !== undefined ? parsed.current : DEFAULT_STATE.current,
        history: Array.isArray(parsed.history) ? parsed.history.slice(-40) : [],
        checkedStatuses:
          parsed.checkedStatuses && typeof parsed.checkedStatuses === 'object'
            ? parsed.checkedStatuses
            : {},
        customStatuses: Array.isArray(parsed.customStatuses) ? parsed.customStatuses : [],
        notes: Array.isArray(parsed.notes) ? parsed.notes : [],
        discoveredLocations: Array.isArray(parsed.discoveredLocations)
          ? parsed.discoveredLocations
          : [],
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  return {
    state,
    navigateTo,
    navigateBack,
    finishExploration,
    toggleStatusPart,
    setStatusParts,
    addCustomStatus,
    upsertNote,
    deleteNote,
    resetCampaign,
    importSave,
  };
}
