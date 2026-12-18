import { useMemo } from 'react';
import { useCompanionState } from '../hooks/useCompanionState';
import type { NavTarget } from '../types/journal';
import { assetUrl } from '../utils/assetUrl';
import { normalizeLocationInitialTarget } from '../utils/textParser';

interface IndexViewProps {
  discoveredLocations: string[];
  onNavigate: (target: NavTarget) => void;
}

export function IndexView({ discoveredLocations, onNavigate }: IndexViewProps) {
  const { campaign } = useCompanionState();

  const locationsList = useMemo(
    () =>
      Object.values(campaign.data.locations).sort(
        (a, b) => Number(a.id) - Number(b.id)
      ),
    [campaign.data]
  );

  return (
    <div className="space-y-4">
      <h1 className="font-display text-xl font-semibold text-[#ede7dc]">
        Lieux ({locationsList.length})
      </h1>

      {/* Locations Grid */}
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {locationsList.map((loc) => {
            const visited = discoveredLocations.includes(loc.id);
            const secCount = Object.keys(loc.sections).length;
            return (
              <button
                key={loc.id}
                type="button"
                onClick={() => onNavigate(normalizeLocationInitialTarget(loc.id, campaign.data))}
                className="group text-left rounded-lg border border-white/10 bg-[#181b21] hover:border-[#d4a359]/55 transition-colors duration-150 overflow-hidden flex items-stretch cursor-pointer"
              >
                <div className="w-24 shrink-0 bg-[#121418] border-r border-white/10 overflow-hidden">
                  <img
                    src={assetUrl(loc.bannerSrc)}
                    alt={loc.name}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3.5 min-w-0 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#9c9489]">
                      <span className="font-mono-num text-[#d4a359] font-medium">{loc.id}</span>
                      {visited && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#89c997]">Exploré</span>
                        </>
                      )}
                    </div>
                    <div className="font-display text-sm font-semibold text-[#ede7dc] group-hover:text-[#f6d9a3] transition-colors mt-0.5 truncate">
                      {loc.name}
                    </div>
                  </div>
                  <div className="text-xs text-[#8d857b] font-mono-num">
                    p. {loc.pageStart}
                    {loc.pageEnd !== loc.pageStart ? `–${loc.pageEnd}` : ''} · {secCount} entrées
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
