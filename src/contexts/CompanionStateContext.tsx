import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { CAMPAIGNS, type CampaignConfig, isValidCampaignId } from '../data/campaigns';
import type {
  CampaignId,
  CompanionSaveState,
  NavTarget,
  PlayerNote,
  StatusDefinition,
} from '../types/journal';
import { parseCampaignFromAppPath, stripBasePath } from '../utils/router';
import { normalizeStatusKey } from '../utils/textParser';

function createDefaultState(campaignId: CampaignId): CompanionSaveState {
  return {
    version: 2,
    campaignId,
    current: null,
    history: [],
    checkedStatuses: {},
    customStatuses: [],
    notes: [],
    discoveredLocations: [],
    narrationAutoPlay: true,
    narrationSpeed: 1,
  };
}

function migrateCheckedStatuses(
  rawChecked: unknown,
  customStatuses: StatusDefinition[],
  officialStatuses: StatusDefinition[]
): Record<string, number[]> {
  if (!rawChecked || typeof rawChecked !== 'object' || Array.isArray(rawChecked)) {
    return {};
  }
  const canonicalByKey = new Map<string, StatusDefinition>();
  for (const st of officialStatuses) {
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

function normalizeParsedState(
  parsed: Partial<CompanionSaveState>,
  campaignId: CampaignId
): CompanionSaveState {
  const campaign = CAMPAIGNS[campaignId];
  const history = Array.isArray(parsed.history) ? parsed.history.slice(-40) : [];
  let current = parsed.current !== undefined ? parsed.current : null;

  if (
    campaignId === 'avalon' &&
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
    campaignId,
    current,
    history,
    checkedStatuses: migrateCheckedStatuses(
      parsed.checkedStatuses,
      customStatuses,
      campaign.data.statuses
    ),
    customStatuses,
    notes: Array.isArray(parsed.notes) ? parsed.notes : [],
    discoveredLocations: Array.isArray(parsed.discoveredLocations)
      ? parsed.discoveredLocations
      : [],
    narrationAutoPlay: Boolean(parsed.narrationAutoPlay ?? true),
    narrationSpeed: Number(parsed.narrationSpeed) || 1,
  };
}

function loadInitialCampaignState(campaignId: CampaignId): CompanionSaveState {
  const storageKey = CAMPAIGNS[campaignId].storageKey;
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return createDefaultState(campaignId);
    const parsed = JSON.parse(raw) as Partial<CompanionSaveState>;
    return normalizeParsedState(parsed, campaignId);
  } catch {
    return createDefaultState(campaignId);
  }
}

function loadInitialAllStates(): Record<CampaignId, CompanionSaveState> {
  return {
    avalon: loadInitialCampaignState('avalon'),
    lk: loadInitialCampaignState('lk'),
    aol: loadInitialCampaignState('aol'),
    rd: loadInitialCampaignState('rd'),
  };
}

function detectInitialCampaignId(): CampaignId {
  if (typeof window === 'undefined') return 'avalon';
  return parseCampaignFromAppPath(stripBasePath(window.location.pathname)).campaignId;
}

export interface ImportSaveResult {
  ok: boolean;
  campaignId?: CampaignId;
  current?: NavTarget | null;
}

export interface CompanionStateContextValue {
  campaignId: CampaignId;
  campaign: CampaignConfig;
  setCampaignId: (id: CampaignId) => void;
  state: CompanionSaveState;
  getSavedCurrent: (id: CampaignId) => NavTarget | null;
  navigateTo: (next: NavTarget) => void;
  navigateBack: () => void;
  finishExploration: () => void;
  syncCurrentFromRoute: (next: NavTarget | null, targetCampaignId?: CampaignId) => void;
  toggleStatusPart: (name: string, part: number) => void;
  setStatusParts: (name: string, parts: number[], add: boolean) => void;
  addCustomStatus: (name: string, parts: number) => void;
  upsertNote: (note: Omit<PlayerNote, 'updatedAt'>) => void;
  deleteNote: (id: string) => void;
  resetCampaign: () => void;
  importSave: (rawJson: string) => ImportSaveResult;
  setNarrationAutoPlay: (enabled: boolean) => void;
  setNarrationSpeed: (speed: number) => void;
}

const CompanionStateContext = createContext<CompanionStateContextValue | null>(null);

export function CompanionStateProvider({ children }: { children: ReactNode }) {
  const [campaignId, setCampaignId] = useState<CampaignId>(detectInitialCampaignId);
  const [statesByCampaign, setStatesByCampaign] =
    useState<Record<CampaignId, CompanionSaveState>>(loadInitialAllStates);

  const statesRef = useRef(statesByCampaign);
  statesRef.current = statesByCampaign;

  useEffect(() => {
    try {
      localStorage.setItem(
        CAMPAIGNS.avalon.storageKey,
        JSON.stringify(statesByCampaign.avalon)
      );
    } catch {
      // Ignore storage quota issues silently
    }
  }, [statesByCampaign.avalon]);

  useEffect(() => {
    try {
      localStorage.setItem(
        CAMPAIGNS.lk.storageKey,
        JSON.stringify(statesByCampaign.lk)
      );
    } catch {
      // Ignore storage quota issues silently
    }
  }, [statesByCampaign.lk]);

  useEffect(() => {
    try {
      localStorage.setItem(
        CAMPAIGNS.aol.storageKey,
        JSON.stringify(statesByCampaign.aol)
      );
    } catch {
      // Ignore storage quota issues silently
    }
  }, [statesByCampaign.aol]);

  useEffect(() => {
    try {
      localStorage.setItem(
        CAMPAIGNS.rd.storageKey,
        JSON.stringify(statesByCampaign.rd)
      );
    } catch {
      // Ignore storage quota issues silently
    }
  }, [statesByCampaign.rd]);

  const campaign = CAMPAIGNS[campaignId];
  const state = statesByCampaign[campaignId];

  const getSavedCurrent = useCallback(
    (id: CampaignId): NavTarget | null => statesRef.current[id]?.current ?? null,
    []
  );

  const updateActiveState = useCallback(
    (
      updater: (prev: CompanionSaveState) => CompanionSaveState,
      targetId?: CampaignId
    ) => {
      const resolvedId = targetId ?? campaignId;
      setStatesByCampaign((prevAll) => {
        const prev = prevAll[resolvedId];
        const next = updater(prev);
        if (next === prev) return prevAll;
        return { ...prevAll, [resolvedId]: next };
      });
    },
    [campaignId]
  );

  const navigateTo = useCallback(
    (next: NavTarget) => {
      updateActiveState((prev) => {
        const same =
          prev.current !== null &&
          prev.current.kind === next.kind &&
          (prev.current.kind === 'secret' && next.kind === 'secret'
            ? prev.current.secretId === next.secretId
            : prev.current.kind === 'location' && next.kind === 'location'
              ? prev.current.locationId === next.locationId &&
                prev.current.sectionId === next.sectionId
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
    },
    [updateActiveState]
  );

  const navigateBack = useCallback(() => {
    updateActiveState((prev) => {
      if (prev.history.length === 0) return prev;
      const next = prev.history[prev.history.length - 1];
      return {
        ...prev,
        current: next,
        history: prev.history.slice(0, -1),
      };
    });
  }, [updateActiveState]);

  const finishExploration = useCallback(() => {
    updateActiveState((prev) => ({
      ...prev,
      current: null,
      history: prev.current ? [...prev.history.slice(-39), prev.current] : prev.history,
    }));
  }, [updateActiveState]);

  const syncCurrentFromRoute = useCallback(
    (next: NavTarget | null, targetCampaignId?: CampaignId) => {
      updateActiveState((prev) => {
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
      }, targetCampaignId);
    },
    [updateActiveState]
  );

  const toggleStatusPart = useCallback(
    (name: string, part: number) => {
      updateActiveState((prev) => {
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
    },
    [updateActiveState]
  );

  const setStatusParts = useCallback(
    (name: string, parts: number[], add: boolean) => {
      updateActiveState((prev) => {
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
    },
    [updateActiveState]
  );

  const addCustomStatus = useCallback(
    (name: string, parts: number) => {
      const clean = name.replace(/[\s.,;:!?]+$/g, '').trim();
      if (!clean) return;
      const officialStatuses = CAMPAIGNS[campaignId].data.statuses;
      updateActiveState((prev) => {
        const cleanKey = normalizeStatusKey(clean);
        const existsOfficial = officialStatuses.some(
          (s) => normalizeStatusKey(s.name) === cleanKey
        );
        const existsCustom = prev.customStatuses.some(
          (s) => normalizeStatusKey(s.name) === cleanKey
        );
        if (existsOfficial || existsCustom) return prev;
        const newDef: StatusDefinition = {
          name: clean,
          parts: Math.max(1, Math.min(12, parts)),
        };
        return {
          ...prev,
          customStatuses: [...prev.customStatuses, newDef],
          checkedStatuses: { ...prev.checkedStatuses, [clean]: [1] },
        };
      });
    },
    [campaignId, updateActiveState]
  );

  const upsertNote = useCallback(
    (note: Omit<PlayerNote, 'updatedAt'>) => {
      updateActiveState((prev) => {
        const nextNote: PlayerNote = { ...note, updatedAt: Date.now() };
        const idx = prev.notes.findIndex((n) => n.id === note.id);
        const notes =
          idx >= 0
            ? prev.notes.map((n, i) => (i === idx ? nextNote : n))
            : [nextNote, ...prev.notes];
        return { ...prev, notes };
      });
    },
    [updateActiveState]
  );

  const deleteNote = useCallback(
    (id: string) => {
      updateActiveState((prev) => ({
        ...prev,
        notes: prev.notes.filter((n) => n.id !== id),
      }));
    },
    [updateActiveState]
  );

  const resetCampaign = useCallback(() => {
    setStatesByCampaign((prevAll) => ({
      ...prevAll,
      [campaignId]: createDefaultState(campaignId),
    }));
  }, [campaignId]);

  const importSave = useCallback((rawJson: string): ImportSaveResult => {
    try {
      const parsed = JSON.parse(rawJson) as Partial<CompanionSaveState>;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { ok: false };
      }
      const hasKnownShape =
        'current' in parsed ||
        Array.isArray(parsed.notes) ||
        (parsed.checkedStatuses !== undefined &&
          typeof parsed.checkedStatuses === 'object' &&
          parsed.checkedStatuses !== null);
      if (!hasKnownShape) return { ok: false };

      let targetCampaignId: CampaignId = 'avalon';
      if (isValidCampaignId(parsed.campaignId)) {
        targetCampaignId = parsed.campaignId;
      } else if (
        parsed.current?.kind === 'location' &&
        !CAMPAIGNS.avalon.data.locations[parsed.current.locationId]
      ) {
        if (CAMPAIGNS.lk.data.locations[parsed.current.locationId]) {
          targetCampaignId = 'lk';
        } else if (CAMPAIGNS.aol.data.locations[parsed.current.locationId]) {
          targetCampaignId = 'aol';
        } else if (CAMPAIGNS.rd.data.locations[parsed.current.locationId]) {
          targetCampaignId = 'rd';
        }
      }

      const normalized = normalizeParsedState(parsed, targetCampaignId);
      setCampaignId(targetCampaignId);
      setStatesByCampaign((prevAll) => ({
        ...prevAll,
        [targetCampaignId]: normalized,
      }));
      return {
        ok: true,
        campaignId: targetCampaignId,
        current: normalized.current,
      };
    } catch {
      return { ok: false };
    }
  }, []);

  const setNarrationAutoPlay = useCallback(
    (enabled: boolean) => {
      updateActiveState((prev) => ({
        ...prev,
        narrationAutoPlay: enabled,
      }));
    },
    [updateActiveState]
  );

  const setNarrationSpeed = useCallback(
    (speed: number) => {
      updateActiveState((prev) => ({
        ...prev,
        narrationSpeed: speed,
      }));
    },
    [updateActiveState]
  );

  const value = useMemo<CompanionStateContextValue>(
    () => ({
      campaignId,
      campaign,
      setCampaignId,
      state,
      getSavedCurrent,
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
      campaignId,
      campaign,
      state,
      getSavedCurrent,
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
