import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Download, Upload, X } from 'lucide-react';
import { JOURNAL_DATA } from './data/journalData.js';
import { AmbientAudioBar } from './components/AmbientAudioBar';
import { ExplorationView } from './components/ExplorationView';
import { IndexView } from './components/IndexView';
import { NotesView } from './components/NotesView';
import { StatusTrackerView } from './components/StatusTrackerView';
import { useAppRouter } from './hooks/useAppRouter';
import { useCompanionState } from './hooks/useCompanionState';
import { useUmamiSession } from './hooks/useUmamiSession';
import type { NavTarget } from './types/journal';
import { trackEvent } from './utils/analytics';
import { routeToTarget, targetToRoute } from './utils/router';
import { normalizeLocationInitialTarget } from './utils/textParser';

export default function App() {
  const {
    state,
    navigateTo,
    finishExploration,
    syncCurrentFromRoute,
    toggleStatusPart,
    setStatusParts,
    addCustomStatus,
    upsertNote,
    deleteNote,
    resetCampaign,
    importSave,
  } = useCompanionState();

  const { route, modal, navigateRoute, openModal, closeModal } = useAppRouter(state.current);
  useUmamiSession(route, modal);

  const [jumpOpen, setJumpOpen] = useState(false);
  const [jumpType, setJumpType] = useState<'location' | 'secret'>('location');
  const [jumpCode, setJumpCode] = useState('');
  const [jumpError, setJumpError] = useState('');
  const [footerNotice, setFooterNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const footerImportRef = useRef<HTMLInputElement>(null);

  const tab = route.kind === 'index' ? 'index' : 'exploration';
  const statusesOpen = modal === 'statuses';
  const notesOpen = modal === 'notes';
  const musicOpen = modal === 'music';

  // Keep persisted exploration state synchronized with URL route (deep links + Back/Forward)
  useEffect(() => {
    if (route.kind === 'index') return;
    syncCurrentFromRoute(routeToTarget(route));
  }, [route, syncCurrentFromRoute]);

  useEffect(() => {
    if (!statusesOpen && !notesOpen && !jumpOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (jumpOpen) setJumpOpen(false);
        else if (statusesOpen || notesOpen) closeModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [statusesOpen, notesOpen, jumpOpen, closeModal]);

  const handleNavigate = useCallback(
    (target: NavTarget) => {
      navigateTo(target);
      navigateRoute(targetToRoute(target));
    },
    [navigateTo, navigateRoute]
  );

  const handleFinishExploration = useCallback(() => {
    finishExploration();
    navigateRoute({ kind: 'home' });
  }, [finishExploration, navigateRoute]);

  const handleGoToExplorationTab = useCallback(() => {
    navigateRoute(targetToRoute(state.current));
  }, [navigateRoute, state.current]);

  const handleImportWithRouting = useCallback(
    (rawJson: string): boolean => {
      const ok = importSave(rawJson);
      if (ok) {
        try {
          const parsed = JSON.parse(rawJson) as { current?: NavTarget | null };
          if (parsed.current !== undefined) {
            navigateRoute(targetToRoute(parsed.current));
          }
        } catch {
          // Ignore secondary parse failures
        }
      }
      return ok;
    },
    [importSave, navigateRoute]
  );

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = jumpCode.replace(/\D/g, '');
    if (!cleaned) {
      setJumpError('Saisissez un numéro.');
      return;
    }
    let jumpTarget = cleaned;
    if (jumpType === 'location') {
      if (!JOURNAL_DATA.locations[cleaned]) {
        setJumpError(`Le lieu ${cleaned} n’existe pas.`);
        return;
      }
      handleNavigate(normalizeLocationInitialTarget(cleaned));
    } else {
      const normalized = String(Number.parseInt(cleaned, 10));
      const targetId = JOURNAL_DATA.secrets[normalized]
        ? normalized
        : JOURNAL_DATA.secrets[cleaned]
          ? cleaned
          : null;
      if (!targetId) {
        setJumpError(`Le secret ${cleaned} n’existe pas.`);
        return;
      }
      jumpTarget = targetId;
      handleNavigate({ kind: 'secret', secretId: targetId });
    }
    trackEvent('jump-submit', {
      type: jumpType,
      target: jumpTarget,
    });
    setJumpCode('');
    setJumpError('');
    setJumpOpen(false);
  };

  const handleExportAll = () => {
    trackEvent('save-export', { origin: 'footer' });
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tainted-grail-avalon-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportAll = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ok = handleImportWithRouting(text);
    trackEvent('save-import', { origin: 'footer', success: ok });
    setFooterNotice(
      ok
        ? { ok: true, text: 'Sauvegarde importée avec succès.' }
        : { ok: false, text: 'Fichier JSON invalide.' }
    );
    e.target.value = '';
    setTimeout(() => setFooterNotice(null), 3500);
  };

  const activeExplorationTarget =
    route.kind === 'index' ? state.current : routeToTarget(route);

  return (
    <div className="min-h-screen bg-[#111317] text-[#ede7dc] flex flex-col">
      {/* Top Bar: strict 3-zone contract */}
      <header className="border-b border-white/10 bg-[#14161b]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3 sm:gap-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={handleGoToExplorationTab}
            className="font-display text-sm sm:text-base font-bold tracking-wide text-[#f3ede2] hover:text-[#e2b874] transition-colors truncate min-w-0 cursor-pointer text-left"
          >
            Tainted Grail - Chute d'Avalon - Compagnon
          </button>

          {/* Zone 2: Concise single-line nav links */}
          <nav
            aria-label="Navigation principale"
            className="flex items-center gap-4 sm:gap-6 overflow-x-auto"
          >
            <button
              type="button"
              onClick={handleGoToExplorationTab}
              className={`py-1 text-xs sm:text-sm font-medium transition-colors border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'exploration'
                  ? 'text-[#e2b874] border-[#d4a359]'
                  : 'text-[#b8b0a4] border-transparent hover:text-[#ede7dc] hover:border-white/25'
              }`}
            >
              Exploration
            </button>
            <button
              type="button"
              onClick={() => navigateRoute({ kind: 'index' })}
              className={`py-1 text-xs sm:text-sm font-medium transition-colors border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'index'
                  ? 'text-[#e2b874] border-[#d4a359]'
                  : 'text-[#b8b0a4] border-transparent hover:text-[#ede7dc] hover:border-white/25'
              }`}
            >
              Index
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                trackEvent('jump-open');
                setJumpError('');
                setJumpOpen(true);
              }}
              className="px-3.5 py-1.5 rounded-md bg-[#d4a359] text-[#14161a] text-xs font-semibold hover:bg-[#e2b874] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Aller à
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {tab === 'exploration' && (
          <ExplorationView
            current={activeExplorationTarget}
            history={state.history}
            checkedStatuses={state.checkedStatuses}
            notes={state.notes}
            onNavigate={handleNavigate}
            onBack={() => window.history.back()}
            onFinishExploration={handleFinishExploration}
            onSetStatusParts={setStatusParts}
            onUpsertNote={upsertNote}
            onOpenStatuses={() => openModal('statuses')}
            onOpenNotes={() => openModal('notes')}
          />
        )}

        {tab === 'index' && (
          <IndexView
            discoveredLocations={state.discoveredLocations}
            onNavigate={handleNavigate}
          />
        )}
      </main>

      <footer className="border-t border-white/10 bg-[#14161b]/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs text-[#9c9489] flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>Sauvegarde locale : exploration en cours, notes et statuts</span>
            {footerNotice && (
              <span className={footerNotice.ok ? 'text-[#89c997]' : 'text-[#e5897d]'}>
                {footerNotice.text}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-white/12 bg-[#181b21] text-xs font-medium text-[#ede7dc] hover:border-[#d4a359]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#d4a359]" />
              <span>Exporter</span>
            </button>
            <button
              type="button"
              onClick={() => footerImportRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-white/12 bg-[#181b21] text-xs font-medium text-[#ede7dc] hover:border-[#d4a359]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-[#d4a359]" />
              <span>Importer</span>
            </button>
            <input
              ref={footerImportRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportAll}
              className="hidden"
            />
          </div>
        </div>
      </footer>

      <AmbientAudioBar
        drawerOpen={musicOpen}
        onOpenDrawer={() => openModal('music')}
        onCloseDrawer={closeModal}
      />

      {/* Notes Modal */}
      {notesOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
          aria-label="Carnet de campagne"
        >
          <div
            className="w-full max-w-4xl max-h-[88vh] overflow-y-auto rounded-lg border border-white/15 bg-[#181b21] p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <NotesView
              notes={state.notes}
              fullState={state}
              onUpsertNote={upsertNote}
              onDeleteNote={deleteNote}
              onNavigate={handleNavigate}
              onImportSave={handleImportWithRouting}
              onClose={closeModal}
            />
          </div>
        </div>
      )}

      {/* Statuses Modal */}
      {statusesOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
          aria-label="Gestion des statuts de campagne"
        >
          <div
            className="w-full max-w-4xl max-h-[88vh] overflow-y-auto rounded-lg border border-white/15 bg-[#181b21] p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <StatusTrackerView
              checkedStatuses={state.checkedStatuses}
              customStatuses={state.customStatuses}
              onTogglePart={toggleStatusPart}
              onAddCustomStatus={addCustomStatus}
              onResetCampaign={() => {
                resetCampaign();
                navigateRoute({ kind: 'home' });
              }}
              onClose={closeModal}
            />
          </div>
        </div>
      )}

      {/* Quick Jump Modal */}
      {jumpOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setJumpOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Aller à un lieu ou un secret"
        >
          <div
            className="w-full max-w-md rounded-lg border border-white/15 bg-[#181b21] p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-lg font-semibold text-[#f3ede2]">
                Accès direct
              </h2>
              <button
                type="button"
                onClick={() => setJumpOpen(false)}
                className="p-1.5 text-[#a8a095] hover:text-[#ede7dc] cursor-pointer"
                aria-label="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-md bg-[#111317] border border-white/10">
              <button
                type="button"
                onClick={() => {
                  setJumpType('location');
                  setJumpError('');
                }}
                className={`flex-1 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer ${
                  jumpType === 'location'
                    ? 'bg-[#d4a359] text-[#14161a] font-semibold'
                    : 'text-[#b8b0a4] hover:text-[#ede7dc]'
                }`}
              >
                Lieu (101–199)
              </button>
              <button
                type="button"
                onClick={() => {
                  setJumpType('secret');
                  setJumpError('');
                }}
                className={`flex-1 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer ${
                  jumpType === 'secret'
                    ? 'bg-[#d4a359] text-[#14161a] font-semibold'
                    : 'text-[#b8b0a4] hover:text-[#ede7dc]'
                }`}
              >
                Secret (1–801)
              </button>
            </div>

            <form onSubmit={handleJumpSubmit} className="space-y-3">
              <div className="flex items-center gap-2.5">
                <input
                  type="text"
                  inputMode="numeric"
                  autoFocus
                  value={jumpCode}
                  onChange={(e) => {
                    setJumpCode(e.target.value.replace(/\D/g, ''));
                    if (jumpError) setJumpError('');
                  }}
                  placeholder={jumpType === 'location' ? 'Ex. 101, 153, 199' : 'Ex. 507, 696'}
                  className="flex-1 px-3 py-2 rounded-md bg-[#111317] border border-white/15 text-sm font-mono-num text-[#ede7dc] placeholder:text-[#6f685f] focus:border-[#d4a359] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#d4a359] text-[#14161a] text-xs font-semibold hover:bg-[#e2b874] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Ouvrir</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              {jumpError && <p className="text-xs text-[#e5897d]">{jumpError}</p>}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
