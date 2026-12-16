import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { JOURNAL_DATA } from '../data/journalData.js';
import type {
  CompanionSaveState,
  NavTarget,
  PlayerNote,
  StatusDefinition,
} from '../types/journal';
import { normalizeStatusKey } from '../utils/textParser';

const STORAGE_KEY = 'tainted-grail-companion-v1';

const DEFAULT_STATE: CompanionSaveState = {
  version: 2,
  current: null,
  history: [],
  checkedStatuses: {},
  customStatuses: [],
  notes: [],
  discoveredLocations: [],
  narrationAutoPlay: true,
  narrationSpeed: 1,
};

function migrateCheckedStatuses(
  rawChecked: unknown,
  customStatuses: StatusDefinition[]
): Record<string, number[]> {
  if (!rawChecked || typeof rawChecked !== 'object' || Array.isArray(rawChecked)) {
    return {};
  }
  const canonicalByKey = new Map<string, StatusDefinition>();
  for (const st of JOURNAL_DATA.statuses) {
    canonicalByKey.set(normalizeStatusKey(st.name), st);
  }
  for (const st of customStatuses) {
    const key = normalizeStatusKey(st.name);
    if (!canonicalByKey.has(key)) canonicalByKey.set(key, st);
  }

  const migrated: Record<string, number[]> = {};
  for (const [rawName, rawParts] of Object.entries(rawChecked as Record<string, unknown>)) {
    if (!Array.isArray(rawParts)) continue;
    const def = canonicalByKey.get(normalizeStatusKey(rawName));
    const targetName = def ? def.name : rawName;
    const maxPart = def ? def.parts : 12;
    const merged = new Set<number>(migrated[targetName] || []);
    for (const p of rawParts) {
      if (typeof p === 'number' && Number.isInteger(p) && p >= 1 && p <= maxPart) {
        merged.add(p);
      }
    }
    if (merged.size > 0) {
      migrated[targetName] = Array.from(merged).sort((a, b) => a - b);
    }
  }
  return migrated;
}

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

    const customStatuses = Array.isArray(parsed.customStatuses) ? parsed.customStatuses : [];

    return {
      version: 2,
      current,
      history,
      checkedStatuses: migrateCheckedStatuses(parsed.checkedStatuses, customStatuses),
      customStatuses,
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      discoveredLocations: Array.isArray(parsed.discoveredLocations)
        ? parsed.discoveredLocations
        : [],
      narrationAutoPlay: Boolean(parsed.narrationAutoPlay ?? true),
      narrationSpeed: Number(parsed.narrationSpeed) || 1,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export interface CompanionStateContextValue {
  state: CompanionSaveState;
  navigateTo: (next: NavTarget) => void;
  navigateBack: () => void;
  finishExploration: () => void;
  syncCurrentFromRoute: (next: NavTarget | null) => void;
  toggleStatusPart: (name: string, part: number) => void;
  setStatusParts: (name: string, parts: number[], add: boolean) => void;
  addCustomStatus: (name: string, parts: number) => void;
  upsertNote: (note: Omit<PlayerNote, 'updatedAt'>) => void;
  deleteNote: (id: string) => void;
  resetCampaign: () => void;
  importSave: (rawJson: string) => boolean;
  setNarrationAutoPlay: (enabled: boolean) => void;
  setNarrationSpeed: (speed: number) => void;
}

const CompanionStateContext = createContext<CompanionStateContextValue | null>(null);

export function CompanionStateProvider({ children }: { children: ReactNode }) {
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

  const syncCurrentFromRoute = useCallback((next: NavTarget | null) => {
    setState((prev) => {
      const same =
        (prev.current === null && next === null) ||
        (prev.current !== null &&
          next !== null &&
          prev.current.kind === next.kind &&
          (prev.current.kind === 'secret' && next.kind === 'secret'
            ? prev.current.secretId === next.secretId
            : prev.current.kind === 'location' && next.kind === 'location'
              ? prev.current.locationId === next.locationId &&
                prev.current.sectionId === next.sectionId
              : false));
      if (same) return prev;

      const discovered =
        next && next.kind === 'location' && !prev.discoveredLocations.includes(next.locationId)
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
    const clean = name.replace(/[\s.,;:!?]+$/g, '').trim();
    if (!clean) return;
    setState((prev) => {
      const cleanKey = normalizeStatusKey(clean);
      const existsOfficial = JOURNAL_DATA.statuses.some(
        (s) => normalizeStatusKey(s.name) === cleanKey
      );
      const existsCustom = prev.customStatuses.some(
        (s) => normalizeStatusKey(s.name) === cleanKey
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
      const customStatuses = Array.isArray(parsed.customStatuses) ? parsed.customStatuses : [];
      setState({
        version: 2,
        current: parsed.current !== undefined ? parsed.current : DEFAULT_STATE.current,
        history: Array.isArray(parsed.history) ? parsed.history.slice(-40) : [],
        checkedStatuses: migrateCheckedStatuses(parsed.checkedStatuses, customStatuses),
        customStatuses,
        notes: Array.isArray(parsed.notes) ? parsed.notes : [],
        discoveredLocations: Array.isArray(parsed.discoveredLocations)
          ? parsed.discoveredLocations
          : [],
        narrationAutoPlay: Boolean(parsed.narrationAutoPlay ?? true),
        narrationSpeed: Number(parsed.narrationSpeed) || 1,
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  const setNarrationAutoPlay = useCallback((enabled: boolean) => {
    setState((prev) => ({
      ...prev,
      narrationAutoPlay: enabled,
    }));
  }, []);

  const setNarrationSpeed = useCallback((speed: number) => {
    setState((prev) => ({
      ...prev,
      narrationSpeed: speed,
    }));
  }, []);

  const value = useMemo<CompanionStateContextValue>(
    () => ({
      state,
      navigateTo,
      navigateBack,
      finishExploration,
      syncCurrentFromRoute,
      toggleStatusPart,
      setStatusParts,
      addCustomStatus,
      upsertNote,
      deleteNote,
      resetCampaign,
      importSave,
      setNarrationAutoPlay,
      setNarrationSpeed,
    }),
    [
      state,
      navigateTo,
      navigateBack,
      finishExploration,
      syncCurrentFromRoute,
      toggleStatusPart,
      setStatusParts,
      addCustomStatus,
      upsertNote,
      deleteNote,
      resetCampaign,
      importSave,
      setNarrationAutoPlay,
      setNarrationSpeed,
    ]
  );

  return (
    <CompanionStateContext.Provider value={value}>{children}</CompanionStateContext.Provider>
  );
}

export function useCompanionStateContext(): CompanionStateContextValue {
  const ctx = useContext(CompanionStateContext);
  if (!ctx) {
    throw new Error('useCompanionState must be used within a CompanionStateProvider');
  }
  return ctx;
}
