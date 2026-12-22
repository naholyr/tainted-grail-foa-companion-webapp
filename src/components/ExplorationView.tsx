import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Eye, EyeOff, Plus } from 'lucide-react';
import { useCompanionState } from '../hooks/useCompanionState';
import type { NavTarget, PlayerNote, SpecialBox } from '../types/journal';
import { trackEvent } from '../utils/analytics';
import { assetUrl } from '../utils/assetUrl';
import { normalizeLocationInitialTarget } from '../utils/textParser';
import {
  boxTrackId,
  introTrackId,
  secretTrackId,
  sectionTrackId,
  useNarrationManifest,
  type NarrationTrackEntry,
} from '../hooks/useNarrationManifest';
import { BlockRenderer } from './BlockRenderer';
import { NarrationPlayer } from './NarrationPlayer';

interface ExplorationViewProps {
  current: NavTarget | null;
  history: NavTarget[];
  checkedStatuses: Record<string, number[]>;
  notes: PlayerNote[];
  onNavigate: (target: NavTarget) => void;
  onBack: () => void;
  onFinishExploration: () => void;
  onSetStatusParts: (name: string, parts: number[], add: boolean) => void;
  onUpsertNote: (note: Omit<PlayerNote, 'updatedAt'>) => void;
  onOpenStatuses: () => void;
  onOpenNotes: () => void;
}

function TwilightDrawer({
  dreamBox,
  nightmareBox,
  combinedBox,
  context,
  checkedStatuses,
  onNavigate,
  onFinishExploration,
  onSetStatusParts,
  getTrack,
}: {
  dreamBox?: SpecialBox;
  nightmareBox?: SpecialBox;
  combinedBox?: SpecialBox;
  context: { kind: 'location'; locationId: string };
  checkedStatuses: Record<string, number[]>;
  onNavigate: (target: NavTarget) => void;
  onFinishExploration: () => void;
  onSetStatusParts: (name: string, parts: number[], add: boolean) => void;
  getTrack: (trackId: string | null) => NarrationTrackEntry | null;
}) {
  const [active, setActive] = useState<'RÊVE' | 'CAUCHEMAR' | 'RÊVE_ET_CAUCHEMAR' | null>(null);

  const selectedBox =
    active === 'RÊVE'
      ? dreamBox
      : active === 'CAUCHEMAR'
        ? nightmareBox
        : active === 'RÊVE_ET_CAUCHEMAR'
          ? combinedBox
          : null;

  const hasSeparateBoxes = Boolean(dreamBox || nightmareBox);

  return (
    <div className="rounded-lg border border-white/12 bg-[#16181d] overflow-hidden">
      <div className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h4 className="font-display text-sm font-semibold text-[#ede7dc] tracking-wide">
            Crépuscule
          </h4>
          {hasSeparateBoxes && !combinedBox && (
            <p className="text-xs text-[#9c9489] mt-0.5">
              Cauchemar si vous êtes devenu fou, Rêve sinon
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {combinedBox && (
            <button
              type="button"
              aria-expanded={active === 'RÊVE_ET_CAUCHEMAR'}
              onClick={() =>
                setActive((prev) => {
                  const next = prev === 'RÊVE_ET_CAUCHEMAR' ? null : 'RÊVE_ET_CAUCHEMAR';
                  if (next) trackEvent('dream-nightmare-open', { locationId: context.locationId });
                  return next;
                })
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active === 'RÊVE_ET_CAUCHEMAR'
                  ? 'border-[#d4a359] bg-[#d4a359] text-[#14161a] font-semibold'
                  : 'border-white/15 bg-[#1f2229] text-[#e2b874] hover:border-[#d4a359]'
              }`}
            >
              {active === 'RÊVE_ET_CAUCHEMAR' ? (
                <EyeOff className="w-3.5 h-3.5" />
              ) : (
                <Eye className="w-3.5 h-3.5" />
              )}
              <span>Rêve et Cauchemar</span>
            </button>
          )}

          {dreamBox && (
            <button
              type="button"
              aria-expanded={active === 'RÊVE'}
              onClick={() =>
                setActive((prev) => {
                  const next = prev === 'RÊVE' ? null : 'RÊVE';
                  if (next) trackEvent('dream-open', { locationId: context.locationId });
                  return next;
                })
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active === 'RÊVE'
                  ? 'border-[#d4a359] bg-[#d4a359] text-[#14161a] font-semibold'
                  : 'border-white/15 bg-[#1f2229] text-[#e2b874] hover:border-[#d4a359]'
              }`}
            >
              {active === 'RÊVE' ? (
                <EyeOff className="w-3.5 h-3.5" />
              ) : (
                <Eye className="w-3.5 h-3.5" />
              )}
              <span>Rêve</span>
            </button>
          )}

          {nightmareBox && (
            <button
              type="button"
              aria-expanded={active === 'CAUCHEMAR'}
              onClick={() =>
                setActive((prev) => {
                  const next = prev === 'CAUCHEMAR' ? null : 'CAUCHEMAR';
                  if (next) trackEvent('nightmare-open', { locationId: context.locationId });
                  return next;
                })
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active === 'CAUCHEMAR'
                  ? 'border-[#d4a359] bg-[#d4a359] text-[#14161a] font-semibold'
                  : 'border-white/15 bg-[#1f2229] text-[#e2b874] hover:border-[#d4a359]'
              }`}
            >
              {active === 'CAUCHEMAR' ? (
                <EyeOff className="w-3.5 h-3.5" />
              ) : (
                <Eye className="w-3.5 h-3.5" />
              )}
              <span>Cauchemar</span>
            </button>
          )}
        </div>
      </div>

      {selectedBox && active && (
        <div className="px-4 pb-4 pt-3 border-t border-white/10 bg-[#14161b] space-y-3">
          <NarrationPlayer
            trackId={boxTrackId(context.locationId, active, 0)}
            track={getTrack(boxTrackId(context.locationId, active, 0))}
            label={
              active === 'RÊVE'
                ? 'Narration · Rêve'
                : active === 'CAUCHEMAR'
                  ? 'Narration · Cauchemar'
                  : 'Narration · Rêve et Cauchemar'
            }
          />
          <BlockRenderer
            blocks={selectedBox.blocks}
            context={context}
            checkedStatuses={checkedStatuses}
            onNavigate={onNavigate}
            onFinishExploration={onFinishExploration}
            onSetStatusParts={onSetStatusParts}
          />
        </div>
      )}
    </div>
  );
}

function MenhirDrawer({
  box,
  menhirIndex,
  context,
  checkedStatuses,
  onNavigate,
  onFinishExploration,
  onSetStatusParts,
  getTrack,
}: {
  box: SpecialBox;
  menhirIndex: number;
  context: { kind: 'location'; locationId: string };
  checkedStatuses: Record<string, number[]>;
  onNavigate: (target: NavTarget) => void;
  onFinishExploration: () => void;
  onSetStatusParts: (name: string, parts: number[], add: boolean) => void;
  getTrack: (trackId: string | null) => NarrationTrackEntry | null;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-lg border border-white/12 bg-[#16181d] hover:border-[#d4a359]/45 transition-colors duration-150 overflow-hidden">
      <div
        onClick={() => setOpen((v) => !v)}
        className="px-4 py-3.5 flex items-center justify-between gap-4 cursor-pointer group"
      >
        <div className="min-w-0">
          <h4 className="font-display text-sm font-semibold text-[#ede7dc] tracking-wide">
            Menhir local
          </h4>
          <p className="text-xs text-[#9c9489] mt-0.5">
            Conditions d’activation et coûts pour dresser un menhir ici.
          </p>
        </div>
        <button
          type="button"
          aria-expanded={open}
          onClick={(e) => {
            e.stopPropagation();
            setOpen((v) => !v);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-white/15 bg-[#1f2229] text-xs font-medium text-[#e2b874] group-hover:border-[#d4a359] group-hover:bg-[#d4a359] group-hover:text-[#14161a] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {open ? (
            <>
              <EyeOff className="w-3.5 h-3.5" />
              <span>Masquer</span>
            </>
          ) : (
            <>
              <Eye className="w-3.5 h-3.5" />
              <span>Consulter</span>
            </>
          )}
        </button>
      </div>

      {open && (
        <div className="px-4 pb-4 pt-3 border-t border-white/10 bg-[#14161b] space-y-3">
          <NarrationPlayer
            trackId={boxTrackId(context.locationId, 'MENHIR', menhirIndex)}
            track={getTrack(boxTrackId(context.locationId, 'MENHIR', menhirIndex))}
            label="Narration · Menhir"
          />
          <BlockRenderer
            blocks={box.blocks}
            context={context}
            checkedStatuses={checkedStatuses}
            onNavigate={onNavigate}
            onFinishExploration={onFinishExploration}
            onSetStatusParts={onSetStatusParts}
          />
        </div>
      )}
    </div>
  );
}

function DanseMacabreDrawer({
  box,
  index,
  context,
  checkedStatuses,
  onNavigate,
  onFinishExploration,
  onSetStatusParts,
  getTrack,
}: {
  box: SpecialBox;
  index: number;
  context: { kind: 'location'; locationId: string };
  checkedStatuses: Record<string, number[]>;
  onNavigate: (target: NavTarget) => void;
  onFinishExploration: () => void;
  onSetStatusParts: (name: string, parts: number[], add: boolean) => void;
  getTrack: (trackId: string | null) => NarrationTrackEntry | null;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-lg border border-[#a94442]/35 bg-[#1b1517] hover:border-[#d46a68]/55 transition-colors duration-150 overflow-hidden">
      <div
        onClick={() => setOpen((v) => !v)}
        className="px-4 py-3.5 flex items-center justify-between gap-4 cursor-pointer group"
      >
        <div className="min-w-0">
          <h4 className="font-display text-sm font-semibold text-[#f1d8d7] tracking-wide">
            Danse Macabre
          </h4>
          <p className="text-xs text-[#b59797] mt-0.5">
            À lire uniquement lorsque vous contrôlez la Danse Macabre.
          </p>
        </div>
        <button
          type="button"
          aria-expanded={open}
          onClick={(e) => {
            e.stopPropagation();
            setOpen((v) => !v);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#a94442]/45 bg-[#261a1c] text-xs font-medium text-[#e99a98] group-hover:border-[#d46a68] group-hover:bg-[#a94442] group-hover:text-[#f8eeee] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {open ? (
            <>
              <EyeOff className="w-3.5 h-3.5" />
              <span>Masquer</span>
            </>
          ) : (
            <>
              <Eye className="w-3.5 h-3.5" />
              <span>Consulter</span>
            </>
          )}
        </button>
      </div>

      {open && (
        <div className="px-4 pb-4 pt-3 border-t border-[#a94442]/25 bg-[#161214] space-y-3">
          <NarrationPlayer
            trackId={boxTrackId(context.locationId, 'DANSE_MACABRE', index)}
            track={getTrack(boxTrackId(context.locationId, 'DANSE_MACABRE', index))}
            label="Narration · Danse Macabre"
          />
          <BlockRenderer
            blocks={box.blocks}
            context={context}
            checkedStatuses={checkedStatuses}
            onNavigate={onNavigate}
            onFinishExploration={onFinishExploration}
            onSetStatusParts={onSetStatusParts}
          />
        </div>
      )}
    </div>
  );
}

export function ExplorationView({
  current,
  history,
  checkedStatuses,
  notes,
  onNavigate,
  onFinishExploration,
  onSetStatusParts,
  onUpsertNote,
  onOpenStatuses,
  onOpenNotes,
}: ExplorationViewProps) {
  const { campaign } = useCompanionState();
  const [bannerError, setBannerError] = useState(false);
  const [quickNoteTitle, setQuickNoteTitle] = useState('');
  const [quickNoteBody, setQuickNoteBody] = useState('');
  const [noteSavedNotice, setNoteSavedNotice] = useState(false);
  const [directLocCode, setDirectLocCode] = useState('');
  const [directLocError, setDirectLocError] = useState('');
  const { getTrack } = useNarrationManifest(campaign.audioBasePath);

  const activeLocationId = current?.kind === 'location' ? current.locationId : null;
  const loc = activeLocationId ? campaign.data.locations[activeLocationId] : null;
  const secret = current?.kind === 'secret' ? campaign.data.secrets[current.secretId] : null;

  useEffect(() => {
    setBannerError(false);
  }, [campaign.id, activeLocationId]);

  useEffect(() => {
    setDirectLocError('');
  }, [campaign.id]);

  const sortedSectionIds = loc
    ? Object.keys(loc.sections).sort((a, b) => Number(a) - Number(b))
    : [];

  const activeSection =
    loc && current?.kind === 'location' && current.sectionId
      ? loc.sections[current.sectionId] || null
      : null;

  const lastLocation = [...history]
    .reverse()
    .find(
      (h): h is { kind: 'location'; locationId: string; sectionId: string | null } =>
        h.kind === 'location'
    );
  const activeNoteTargetId = activeLocationId || lastLocation?.locationId || null;
  const relatedNotes = activeNoteTargetId
    ? notes.filter((n) => n.locationId === activeNoteTargetId)
    : notes.slice(0, 4);

  const activeStatusEntries = Object.entries(checkedStatuses).sort((a, b) =>
    a[0].localeCompare(b[0], 'fr')
  );

  const saveQuickNote = () => {
    if (!quickNoteBody.trim() && !quickNoteTitle.trim()) return;
    const title =
      quickNoteTitle.trim() ||
      (loc
        ? `Note — ${loc.id} ${loc.name}`
        : current?.kind === 'secret'
          ? `Note — Secret ${current.secretId}`
          : 'Note de campagne');
    onUpsertNote({
      id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title,
      body: quickNoteBody.trim(),
      locationId: activeNoteTargetId,
    });
    trackEvent('note-quick-add', {
      campaign: campaign.id,
      hasLocation: Boolean(activeNoteTargetId),
      locationId: activeNoteTargetId || 'none',
    });
    setQuickNoteTitle('');
    setQuickNoteBody('');
    setNoteSavedNotice(true);
    setTimeout(() => setNoteSavedNotice(false), 2000);
  };

  const handleSaveQuickNote = (e: React.FormEvent) => {
    e.preventDefault();
    saveQuickNote();
  };

  const handleQuickNoteKeyDown = (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      saveQuickNote();
    }
  };

  const handleDirectLocSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = directLocCode.replace(/\D/g, '');
    if (!cleaned) {
      setDirectLocError(`Indiquez un numéro de lieu (ex. ${campaign.locationPlaceholders}).`);
      return;
    }
    if (!campaign.data.locations[cleaned]) {
      setDirectLocError(`Le lieu ${cleaned} n’existe pas dans le journal.`);
      return;
    }
    setDirectLocCode('');
    setDirectLocError('');
    onNavigate(normalizeLocationInitialTarget(cleaned, campaign.data));
  };

  const isWideBanner = Boolean(loc && campaign.wideBannerLocationIds.includes(loc.id));

  return (
    <div className="space-y-6">
      {/* Main 2-column reading + field notes grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-8 items-start">
        {/* Primary Exploration Reader */}
        <section className="min-w-0 space-y-6">
          {current === null ? (
            <div className="rounded-lg border border-white/10 bg-[#181b21] p-6 sm:p-8 space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-medium tracking-wider uppercase text-[#d4a359]">
                  {campaign.name}
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#f3ede2] tracking-wide">
                  Aucune exploration en cours
                </h1>
                <p className="text-sm text-[#a8a095]">
                  Saisissez le numéro d’un lieu pour commencer son exploration.
                </p>
              </div>

              <form onSubmit={handleDirectLocSubmit} className="space-y-2.5 max-w-md">
                <div className="flex items-center gap-2.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label="Numéro de lieu"
                    value={directLocCode}
                    onChange={(e) => {
                      setDirectLocCode(e.target.value.replace(/\D/g, ''));
                      if (directLocError) setDirectLocError('');
                    }}
                    placeholder={`Lieu (ex. ${campaign.locationPlaceholders})`}
                    className="flex-1 px-3.5 py-2.5 rounded-md bg-[#111317] border border-white/15 text-sm font-mono-num text-[#ede7dc] placeholder:text-[#6f685f] focus:border-[#d4a359] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-[#d4a359] text-[#14161a] text-xs font-semibold hover:bg-[#e2b874] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Explorer</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                {directLocError && (
                  <p className="text-xs text-[#e5897d]">{directLocError}</p>
                )}
              </form>
            </div>
          ) : current.kind === 'location' && loc ? (
            <>
              {/* Location Header */}
              <div className="rounded-lg border border-white/10 bg-[#181b21] p-5 flex flex-col sm:flex-row gap-5 items-start">
                <div
                  className={`shrink-0 overflow-hidden rounded-md border border-white/12 bg-[#121418] ${
                    isWideBanner ? 'w-full sm:w-64' : 'w-44 sm:w-48'
                  }`}
                >
                  {!bannerError ? (
                    <img
                      src={assetUrl(loc.bannerSrc)}
                      alt={`${loc.id} — ${loc.name}`}
                      referrerPolicy="no-referrer"
                      onError={() => setBannerError(true)}
                      className="w-full h-auto block object-cover"
                    />
                  ) : (
                    <div className="h-28 flex flex-col items-center justify-center p-3 text-center bg-[#191c22]">
                      <BookOpen className="w-6 h-6 text-[#d4a359] mb-1" />
                      <span className="font-mono-num text-xs text-[#a8a095]">Lieu {loc.id}</span>
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#9c9489]">
                    <span className="font-mono-num text-[#d4a359] font-medium">Lieu {loc.id}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">
                      {loc.pageStart === loc.pageEnd
                        ? `Page ${loc.pageStart}`
                        : `Pages ${loc.pageStart}–${loc.pageEnd}`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{sortedSectionIds.length} entrées</span>
                  </div>

                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#f3ede2] tracking-wide">
                    {loc.name}
                  </h1>

                  {/* Section Selector */}
                  <div className="pt-2 flex flex-wrap items-center gap-1.5">
                    {loc.intro.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onNavigate({ kind: 'location', locationId: loc.id, sectionId: null })}
                        className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          current.sectionId === null
                            ? 'bg-[#d4a359] text-[#14161a] font-semibold'
                            : 'bg-[#121418] text-[#c4bcb0] hover:text-[#ede7dc] border border-white/10'
                        }`}
                      >
                        Introduction
                      </button>
                    )}
                    {sortedSectionIds.map((secId) => (
                      <button
                        key={secId}
                        type="button"
                        onClick={() =>
                          onNavigate({ kind: 'location', locationId: loc.id, sectionId: secId })
                        }
                        className={`min-w-[2rem] px-2 py-1 rounded text-xs font-mono-num transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          current.sectionId === secId
                            ? 'bg-[#d4a359] text-[#14161a] font-semibold'
                            : 'bg-[#121418] text-[#c4bcb0] hover:text-[#ede7dc] border border-white/10'
                        }`}
                      >
                        {secId}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Active Content: Introduction or Section */}
              <div className="pt-2">
                {current.sectionId === null ? (
                  loc.intro.length > 0 ? (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pb-2 border-b border-white/10">
                        <h2 className="shrink-0 font-display text-xl font-semibold text-[#d4a359] whitespace-nowrap leading-none">
                          Introduction
                        </h2>
                        <NarrationPlayer
                          trackId={introTrackId(loc.id)}
                          track={getTrack(introTrackId(loc.id))}
                          label={`Narration · ${loc.name}`}
                          className="flex-1 min-w-[240px] sm:ml-2"
                          borderless
                        />
                      </div>
                      <BlockRenderer
                        blocks={loc.intro}
                        context={{ kind: 'location', locationId: loc.id }}
                        checkedStatuses={checkedStatuses}
                        onNavigate={onNavigate}
                        onFinishExploration={onFinishExploration}
                        onSetStatusParts={onSetStatusParts}
                      />
                    </div>
                  ) : (
                    <p className="text-sm text-[#a8a095]">
                      Ce lieu débute directement à l’entrée 1. Sélectionnez une entrée ci-dessus.
                    </p>
                  )
                ) : activeSection ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pb-2 border-b border-white/10">
                      <h2
                        aria-label={`Entrée ${activeSection.id}`}
                        className="shrink-0 font-display text-xl font-semibold text-[#d4a359] whitespace-nowrap leading-none"
                      >
                        # {activeSection.id}
                      </h2>
                      <NarrationPlayer
                        trackId={sectionTrackId(loc.id, activeSection.id)}
                        track={getTrack(sectionTrackId(loc.id, activeSection.id))}
                        label={`Narration · Entrée ${activeSection.id}`}
                        className="flex-1 min-w-[240px] sm:ml-2"
                        borderless
                      />
                    </div>
                    <BlockRenderer
                      blocks={activeSection.blocks}
                      context={{ kind: 'location', locationId: loc.id }}
                      checkedStatuses={checkedStatuses}
                      onNavigate={onNavigate}
                      onFinishExploration={onFinishExploration}
                      onSetStatusParts={onSetStatusParts}
                    />
                  </div>
                ) : (
                  <div className="rounded-lg border border-white/12 bg-[#181b21] p-5 space-y-3">
                    <p className="text-sm text-[#e5897d]">
                      L’entrée {current.sectionId} n’existe pas dans le lieu {loc.id}.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate(normalizeLocationInitialTarget(loc.id, campaign.data))
                      }
                      className="px-4 py-2 rounded-md bg-[#d4a359] text-[#14161a] text-xs font-semibold cursor-pointer"
                    >
                      Revenir au début du lieu
                    </button>
                  </div>
                )}
              </div>

              {/* Dreams, Nightmares & Menhirs */}
              {loc.specialBoxes.length > 0 && (() => {
                const dreamBox = loc.specialBoxes.find((b) => b.type === 'RÊVE');
                const nightmareBox = loc.specialBoxes.find((b) => b.type === 'CAUCHEMAR');
                const combinedBox = loc.specialBoxes.find((b) => b.type === 'RÊVE_ET_CAUCHEMAR');
                const menhirBoxes = loc.specialBoxes.filter((b) => b.type === 'MENHIR');
                const danseMacabreBoxes = loc.specialBoxes.filter((b) => b.type === 'DANSE_MACABRE');
                return (
                  <div className="pt-8 mt-8 border-t border-white/10 space-y-3">
                    <div className="space-y-1">
                      <h3 className="font-display text-base font-semibold text-[#ede7dc]">
                        Événements du lieu
                      </h3>
                      <p className="text-xs text-[#9c9489]">
                        Masqués par défaut pour éviter toute lecture accidentelle.
                      </p>
                    </div>
                    <div className="space-y-2.5">
                      {(dreamBox || nightmareBox || combinedBox) && (
                        <TwilightDrawer
                          key={`${campaign.id}-${loc.id}-twilight`}
                          dreamBox={dreamBox}
                          nightmareBox={nightmareBox}
                          combinedBox={combinedBox}
                          context={{ kind: 'location', locationId: loc.id }}
                          checkedStatuses={checkedStatuses}
                          onNavigate={onNavigate}
                          onFinishExploration={onFinishExploration}
                          onSetStatusParts={onSetStatusParts}
                          getTrack={getTrack}
                        />
                      )}
                      {menhirBoxes.map((box, bi) => (
                        <MenhirDrawer
                          key={`${campaign.id}-${loc.id}-menhir-${bi}`}
                          box={box}
                          menhirIndex={bi}
                          context={{ kind: 'location', locationId: loc.id }}
                          checkedStatuses={checkedStatuses}
                          onNavigate={onNavigate}
                          onFinishExploration={onFinishExploration}
                          onSetStatusParts={onSetStatusParts}
                          getTrack={getTrack}
                        />
                      ))}
                      {danseMacabreBoxes.map((box, di) => (
                        <DanseMacabreDrawer
                          key={`${campaign.id}-${loc.id}-dm-${di}`}
                          box={box}
                          index={di}
                          context={{ kind: 'location', locationId: loc.id }}
                          checkedStatuses={checkedStatuses}
                          onNavigate={onNavigate}
                          onFinishExploration={onFinishExploration}
                          onSetStatusParts={onSetStatusParts}
                          getTrack={getTrack}
                        />
                      ))}
                    </div>
                  </div>
                );
              })()}
            </>
          ) : current.kind === 'secret' && secret ? (
            <div className="space-y-5">
              <div className="rounded-lg border border-white/10 bg-[#181b21] p-5 space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#9c9489]">
                  <span className="font-mono-num text-[#d4a359] font-medium">Livre des Secrets</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">Page {secret.page}</span>
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#f3ede2]">
                  Secret {secret.id}
                </h1>
              </div>

              <NarrationPlayer
                trackId={secretTrackId(secret.id)}
                track={getTrack(secretTrackId(secret.id))}
                label={`Narration · Secret ${secret.id}`}
              />

              <BlockRenderer
                blocks={secret.blocks}
                context={{ kind: 'secret', secretId: secret.id }}
                checkedStatuses={checkedStatuses}
                onNavigate={onNavigate}
                onFinishExploration={onFinishExploration}
                onSetStatusParts={onSetStatusParts}
              />
            </div>
          ) : (
            <div className="rounded-lg border border-white/12 bg-[#181b21] p-6 space-y-3">
              <h2 className="font-display text-xl font-semibold text-[#e5897d]">
                Entrée introuvable
              </h2>
              <p className="text-sm text-[#c4bcb0]">
                {current.kind === 'secret'
                  ? `Le secret ${current.secretId} ne figure pas dans le journal d’exploration.`
                  : `Le lieu ${current.locationId} n’a pas été trouvé.`}
              </p>
              <button
                type="button"
                onClick={() => onFinishExploration()}
                className="px-4 py-2 rounded-md bg-[#d4a359] text-[#14161a] text-xs font-semibold cursor-pointer"
              >
                Revenir à l’accueil
              </button>
            </div>
          )}
        </section>

        {/* Secondary Utility Column: Field Notes & Active Statuses */}
        <aside className="space-y-6 lg:sticky lg:top-6">
          {/* Active Statuses Quick Summary (entire area clickable) */}
          <button
            type="button"
            onClick={onOpenStatuses}
            className="w-full text-left rounded-lg border border-white/10 bg-[#181b21] hover:border-[#d4a359]/50 transition-colors p-4 space-y-3 cursor-pointer group"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-semibold text-[#ede7dc] group-hover:text-[#f6d9a3] transition-colors">
                Statuts actifs
              </h3>
              <span className="text-xs font-medium text-[#d4a359] group-hover:text-[#f6d9a3] group-hover:underline whitespace-nowrap shrink-0">
                Gérer ({activeStatusEntries.length})
              </span>
            </div>

            {activeStatusEntries.length === 0 ? (
              <p className="text-xs text-[#9c9489] leading-relaxed">
                Aucun statut coché pour l’instant.
              </p>
            ) : (
              <ul className="space-y-1.5 text-xs text-[#d7d0c4] max-h-48 overflow-y-auto pr-1">
                {activeStatusEntries.map(([name, parts]) => (
                  <li key={name} className="flex items-baseline justify-between gap-2">
                    <span className="truncate">{name}</span>
                    <span className="font-mono-num text-[#d4a359] shrink-0">
                      {parts.join(', ')}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </button>

          {/* Quick Field Notes */}
          <div className="rounded-lg border border-white/10 bg-[#181b21] p-4 space-y-3">
            <button
              type="button"
              onClick={onOpenNotes}
              className="w-full flex items-center justify-between gap-2 text-left cursor-pointer group"
            >
              <h3 className="font-display text-sm font-semibold text-[#ede7dc] group-hover:text-[#f6d9a3] transition-colors">
                Notes rapides
              </h3>
              <span className="text-xs font-medium text-[#d4a359] group-hover:text-[#f6d9a3] group-hover:underline whitespace-nowrap shrink-0">
                Carnet ({notes.length})
              </span>
            </button>
            <form onSubmit={handleSaveQuickNote} className="space-y-2.5">
              <input
                type="text"
                value={quickNoteTitle}
                onChange={(e) => setQuickNoteTitle(e.target.value)}
                onKeyDown={handleQuickNoteKeyDown}
                placeholder={loc ? `Titre (ex. Indice ${loc.name})` : 'Titre de la note'}
                className="w-full px-3 py-1.5 rounded-md bg-[#111317] border border-white/12 text-xs text-[#ede7dc] placeholder:text-[#6f685f] focus:border-[#d4a359] focus:outline-none"
              />
              <textarea
                rows={3}
                value={quickNoteBody}
                onChange={(e) => setQuickNoteBody(e.target.value)}
                onKeyDown={handleQuickNoteKeyDown}
                placeholder="Noter un code, une piste, un coût de menhir..."
                className="w-full px-3 py-2 rounded-md bg-[#111317] border border-white/12 text-xs leading-relaxed text-[#ede7dc] placeholder:text-[#6f685f] focus:border-[#d4a359] focus:outline-none resize-y"
              />
              <div className="flex items-center justify-between gap-2">
                <button
                  type="submit"
                  title="Enregistrer (Cmd+Entrée ou Ctrl+Entrée)"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#d4a359] text-[#14161a] text-xs font-semibold hover:bg-[#e2b874] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Enregistrer</span>
                </button>
                {noteSavedNotice && (
                  <span className="text-xs text-[#89c997]">Note ajoutée</span>
                )}
              </div>
            </form>

            {relatedNotes.length > 0 && (
              <div className="pt-3 border-t border-white/10 space-y-2.5">
                <p className="text-xs text-[#9c9489]">
                  {activeNoteTargetId ? `Notes pour le lieu ${activeNoteTargetId}` : 'Dernières notes'}
                </p>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {relatedNotes.map((n) => (
                    <div key={n.id} className="text-xs space-y-0.5 pb-2 border-b border-white/8 last:border-b-0">
                      <div className="font-medium text-[#ede7dc]">{n.title}</div>
                      {n.body && (
                        <p className="text-[#b8b0a4] whitespace-pre-wrap leading-relaxed">{n.body}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
