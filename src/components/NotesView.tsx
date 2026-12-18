import { useMemo, useRef, useState } from 'react';
import { ArrowRight, Download, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { useCompanionState } from '../hooks/useCompanionState';
import type { CompanionSaveState, NavTarget, PlayerNote } from '../types/journal';
import { trackEvent } from '../utils/analytics';
import { normalizeLocationInitialTarget } from '../utils/textParser';

interface NotesViewProps {
  notes: PlayerNote[];
  fullState: CompanionSaveState;
  onUpsertNote: (note: Omit<PlayerNote, 'updatedAt'>) => void;
  onDeleteNote: (id: string) => void;
  onNavigate: (target: NavTarget) => void;
  onImportSave: (rawJson: string) => boolean;
  onClose?: () => void;
}

export function NotesView({
  notes,
  fullState,
  onUpsertNote,
  onDeleteNote,
  onNavigate,
  onImportSave,
  onClose,
}: NotesViewProps) {
  const { campaign } = useCompanionState();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [locationId, setLocationId] = useState<string>('');
  const [query, setQuery] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sortedLocations = useMemo(
    () => Object.values(campaign.data.locations).sort((a, b) => Number(a.id) - Number(b.id)),
    [campaign.data]
  );

  const filteredNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...notes]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .filter((n) => {
        if (!q) return true;
        return (
          n.title.toLowerCase().includes(q) ||
          n.body.toLowerCase().includes(q) ||
          (n.locationId && n.locationId.includes(q))
        );
      });
  }, [notes, query]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !body.trim()) return;
    onUpsertNote({
      id: editingId || `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim() || 'Note sans titre',
      body: body.trim(),
      locationId: locationId || null,
    });
    trackEvent(editingId ? 'note-update' : 'note-create', {
      campaign: campaign.id,
      hasLocation: Boolean(locationId),
      locationId: locationId || 'none',
    });
    setEditingId(null);
    setTitle('');
    setBody('');
    setLocationId('');
  };

  const handleStartEdit = (n: PlayerNote) => {
    setEditingId(n.id);
    setTitle(n.title);
    setBody(n.body);
    setLocationId(n.locationId || '');
  };

  const handleExport = () => {
    trackEvent('save-export', { origin: 'notes', campaign: campaign.id });
    const payload: CompanionSaveState = { ...fullState, campaignId: campaign.id };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${campaign.exportFilenamePrefix}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ok = onImportSave(text);
    trackEvent('save-import', { origin: 'notes', success: ok });
    setImportStatus(
      ok
        ? 'Sauvegarde restaurée avec succès.'
        : 'Fichier invalide : impossible de restaurer la sauvegarde.'
    );
    e.target.value = '';
    setTimeout(() => setImportStatus(null), 3500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-white/10">
        <div className="space-y-1">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#f3ede2]">
            Carnet de campagne · {campaign.name}
          </h2>
          <p className="text-sm text-[#a8a095]">
            <span className="font-mono-num text-[#d4a359]">{notes.length}</span> notes · Sauvegarde et export JSON
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-white/12 bg-[#14161b] text-xs font-medium text-[#ede7dc] hover:border-[#d4a359]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exporter JSON</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-white/12 bg-[#14161b] text-xs font-medium text-[#ede7dc] hover:border-[#d4a359]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Importer JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />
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

      {importStatus && <p className="text-xs text-[#d4a359]">{importStatus}</p>}

      <div className="grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] gap-8 items-start">
        {/* Note Composer */}
        <form
          onSubmit={handleSave}
          className="rounded-lg border border-white/10 bg-[#181b21] p-5 space-y-4"
        >
          <h2 className="font-display text-base font-semibold text-[#ede7dc]">
            {editingId ? 'Modifier la note' : 'Nouvelle note'}
          </h2>

          <div className="space-y-1.5">
            <label htmlFor="note-title" className="block text-xs text-[#9c9489]">
              Titre
            </label>
            <input
              id="note-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex. Enigme du menhir, indice de piste..."
              className="w-full px-3 py-2 rounded-md bg-[#111317] border border-white/12 text-sm text-[#ede7dc] placeholder:text-[#6f685f] focus:border-[#d4a359] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="note-loc" className="block text-xs text-[#9c9489]">
              Lieu associé (optionnel)
            </label>
            <select
              id="note-loc"
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-[#111317] border border-white/12 text-sm text-[#ede7dc] focus:border-[#d4a359] focus:outline-none"
            >
              <option value="">Note générale</option>
              {sortedLocations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.id} — {l.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="note-body" className="block text-xs text-[#9c9489]">
              Contenu
            </label>
            <textarea
              id="note-body"
              rows={6}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Saisissez vos observations, objets, objectifs, codes..."
              className="w-full px-3 py-2 rounded-md bg-[#111317] border border-white/12 text-sm leading-relaxed text-[#ede7dc] placeholder:text-[#6f685f] focus:border-[#d4a359] focus:outline-none resize-y"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#d4a359] text-[#14161a] text-xs font-semibold hover:bg-[#e2b874] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{editingId ? 'Mettre à jour' : 'Enregistrer'}</span>
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setTitle('');
                  setBody('');
                  setLocationId('');
                }}
                className="px-3 py-2 text-xs text-[#a8a095] hover:text-[#ede7dc] cursor-pointer"
              >
                Annuler
              </button>
            )}
          </div>
        </form>

        {/* Saved Notes List */}
        <div className="space-y-4 min-w-0">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[#8d857b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher dans vos notes..."
              className="w-full pl-9 pr-3 py-2 rounded-md bg-[#181b21] border border-white/12 text-sm text-[#ede7dc] placeholder:text-[#6f685f] focus:border-[#d4a359] focus:outline-none"
            />
          </div>

          {filteredNotes.length === 0 ? (
            <div className="rounded-lg border border-white/10 bg-[#16181d] p-8 text-center text-sm text-[#9c9489]">
              Aucune note enregistrée pour le moment.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredNotes.map((n) => {
                const loc = n.locationId ? campaign.data.locations[n.locationId] : null;
                return (
                  <article
                    key={n.id}
                    className="rounded-lg border border-white/10 bg-[#181b21] p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-display text-base font-semibold text-[#ede7dc]">
                          {n.title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#9c9489] mt-0.5">
                          <span>
                            {new Date(n.updatedAt).toLocaleDateString('fr-FR', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          {loc && (
                            <>
                              <span aria-hidden="true">·</span>
                              <button
                                type="button"
                                onClick={() => {
                                  trackEvent('note-navigate-location', {
                                    campaign: campaign.id,
                                    locationId: loc.id,
                                  });
                                  onNavigate(
                                    normalizeLocationInitialTarget(loc.id, campaign.data)
                                  );
                                }}
                                className="inline-flex items-center gap-1 text-[#d4a359] hover:underline cursor-pointer"
                              >
                                <span>{loc.id} {loc.name}</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 text-xs shrink-0">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(n)}
                          className="text-[#c4bcb0] hover:text-[#ede7dc] underline underline-offset-2 cursor-pointer"
                        >
                          Modifier
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            trackEvent('note-delete', { campaign: campaign.id });
                            onDeleteNote(n.id);
                          }}
                          aria-label={`Supprimer ${n.title}`}
                          className="text-[#9c9489] hover:text-[#e5897d] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {n.body && (
                      <p className="text-sm leading-relaxed text-[#d7d0c4] whitespace-pre-wrap">
                        {n.body}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
