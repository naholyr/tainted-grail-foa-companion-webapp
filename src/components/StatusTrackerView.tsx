import { useMemo, useState } from 'react';
import { Check, Plus, RotateCcw, Search, X } from 'lucide-react';
import { JOURNAL_DATA } from '../data/journalData.js';
import type { StatusDefinition } from '../types/journal';

interface StatusTrackerViewProps {
  checkedStatuses: Record<string, number[]>;
  customStatuses: StatusDefinition[];
  onTogglePart: (name: string, part: number) => void;
  onAddCustomStatus: (name: string, parts: number) => void;
  onResetCampaign: () => void;
  onClose?: () => void;
}

type StatusFilter = 'all' | 'active' | 'inactive';

export function StatusTrackerView({
  checkedStatuses,
  customStatuses,
  onTogglePart,
  onAddCustomStatus,
  onResetCampaign,
  onClose,
}: StatusTrackerViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [newName, setNewName] = useState('');
  const [newParts, setNewParts] = useState(1);
  const [confirmReset, setConfirmReset] = useState(false);

  const allStatuses = useMemo(() => {
    const merged = [...JOURNAL_DATA.statuses, ...customStatuses];
    return merged.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  }, [customStatuses]);

  const activeCount = useMemo(
    () => allStatuses.filter((st) => (checkedStatuses[st.name] || []).length > 0).length,
    [allStatuses, checkedStatuses]
  );

  const inactiveCount = useMemo(
    () => allStatuses.filter((st) => (checkedStatuses[st.name] || []).length < st.parts).length,
    [allStatuses, checkedStatuses]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allStatuses.filter((st) => {
      if (q && !st.name.toLowerCase().includes(q)) return false;
      const checked = checkedStatuses[st.name] || [];
      if (filter === 'active' && checked.length === 0) return false;
      if (filter === 'inactive' && checked.length >= st.parts) return false;
      return true;
    });
  }, [allStatuses, checkedStatuses, filter, query]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddCustomStatus(newName, newParts);
    setNewName('');
    setNewParts(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-white/10">
        <div className="space-y-1">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#f3ede2]">
            Statuts de campagne
          </h2>
          <p className="text-sm text-[#a8a095]">
            <span className="font-mono-num text-[#d4a359]">{activeCount}</span> actifs ·{' '}
            <span className="font-mono-num">{allStatuses.length}</span> répertoriés · Sauvegarde locale automatique
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-white/12 bg-[#14161b] text-xs font-medium text-[#c4bcb0] hover:border-[#e5897d]/60 hover:text-[#e5897d] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Réinitialiser</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-md border border-[#e5897d]/40 bg-[#1f1618] px-3 py-1.5">
              <span className="text-xs text-[#f3aca2]">Tout effacer ?</span>
              <button
                type="button"
                onClick={() => {
                  onResetCampaign();
                  setConfirmReset(false);
                }}
                className="px-2.5 py-1 rounded bg-[#e5897d] text-[#14161a] text-xs font-semibold cursor-pointer"
              >
                Confirmer
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-1 rounded text-xs text-[#c4bcb0] hover:text-white cursor-pointer"
              >
                Annuler
              </button>
            </div>
          )}

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="p-2 rounded-md border border-white/12 bg-[#14161b] text-[#a8a095] hover:text-[#ede7dc] hover:border-white/25 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Controls: Filter tabs & search */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#14161b] border border-white/10">
          {(
            [
              { id: 'all', label: 'Tous' },
              { id: 'active', label: `Actifs (${activeCount})` },
              { id: 'inactive', label: `Inactifs (${inactiveCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#d4a359] text-[#14161a] font-semibold'
                  : 'text-[#b8b0a4] hover:text-[#ede7dc]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative flex-1 min-w-[240px] max-w-sm">
          <Search className="w-4 h-4 text-[#8d857b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrer les statuts..."
            className="w-full pl-9 pr-3 py-2 rounded-md bg-[#14161b] border border-white/12 text-sm text-[#ede7dc] placeholder:text-[#6f685f] focus:border-[#d4a359] focus:outline-none"
          />
        </div>
      </div>

      {/* Status List */}
      {filtered.length === 0 ? (
        <p className="py-8 text-center text-sm text-[#9c9489]">
          Aucun statut ne correspond à cette recherche.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((st) => {
            const checked = checkedStatuses[st.name] || [];
            const isAnyChecked = checked.length > 0;
            const partIndices = Array.from({ length: st.parts }, (_, i) => i + 1);

            return (
              <div
                key={st.name}
                className={`rounded-lg border px-4 py-3.5 flex items-center justify-between gap-4 transition-colors ${
                  isAnyChecked
                    ? 'border-[#d4a359]/45 bg-[#1b1d22]'
                    : 'border-white/10 bg-[#16181d]'
                }`}
              >
                <div className="min-w-0">
                  <div
                    className={`text-sm font-medium truncate ${
                      isAnyChecked ? 'text-[#f3ede2]' : 'text-[#d7d0c4]'
                    }`}
                  >
                    {st.name}
                  </div>
                  <div className="text-xs text-[#8d857b] font-mono-num mt-0.5">
                    {st.parts === 1
                      ? isAnyChecked
                        ? 'Coché'
                        : 'Non coché'
                      : `${checked.length}/${st.parts} parties`}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
                  {partIndices.map((p) => {
                    const active = checked.includes(p);
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => onTogglePart(st.name, p)}
                        aria-pressed={active}
                        aria-label={`${st.name} partie ${p}`}
                        className={`w-8 h-8 rounded border text-xs font-mono-num flex items-center justify-center transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#d4a359] border-[#d4a359] text-[#14161a] font-bold'
                            : 'bg-[#111317] border-white/15 text-[#9c9489] hover:border-[#d4a359]/60 hover:text-[#ede7dc]'
                        }`}
                      >
                        {st.parts === 1 && active ? <Check className="w-4 h-4" /> : p}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Custom Status (placed at bottom for exceptional cases) */}
      <form
        onSubmit={handleAdd}
        className="pt-4 border-t border-white/10 flex flex-wrap items-end gap-3"
      >
        <div className="flex-1 min-w-[200px] space-y-1">
          <label htmlFor="custom-status-name" className="block text-xs text-[#9c9489]">
            Ajouter un statut personnalisé
          </label>
          <input
            id="custom-status-name"
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nom du statut..."
            className="w-full px-3 py-1.5 rounded-md bg-[#111317] border border-white/12 text-sm text-[#ede7dc] placeholder:text-[#6f685f] focus:border-[#d4a359] focus:outline-none"
          />
        </div>
        <div className="w-24 space-y-1">
          <label htmlFor="custom-status-parts" className="block text-xs text-[#9c9489]">
            Parties
          </label>
          <input
            id="custom-status-parts"
            type="number"
            min={1}
            max={12}
            value={newParts}
            onChange={(e) => setNewParts(Math.max(1, Math.min(12, Number(e.target.value) || 1)))}
            className="w-full px-3 py-1.5 rounded-md bg-[#111317] border border-white/12 text-sm font-mono-num text-[#ede7dc] focus:border-[#d4a359] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-white/15 bg-[#14161b] text-[#e2b874] text-xs font-semibold hover:border-[#d4a359] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Ajouter</span>
        </button>
      </form>
    </div>
  );
}
