import React from 'react';
import { useCompanionState } from '../hooks/useCompanionState';
import type { NavTarget, TextRun } from '../types/journal';
import { assetUrl } from '../utils/assetUrl';
import { parseRunsWithLinks } from '../utils/textParser';

export function InlineIcon({ id, label }: { id: string; label?: string }) {
  const { campaign } = useCompanionState();
  const def = campaign.data.icons[id];
  if (!def) {
    return <span className="font-mono-num text-xs text-[#d4a359]">[{label || id}]</span>;
  }
  if (def.kind === 'img') {
    return (
      <img
        src={assetUrl(def.src)}
        alt={def.label}
        title={def.label}
        referrerPolicy="no-referrer"
        className="inline-block h-[1.15em] w-auto align-[-0.18em] mx-0.5 rounded-[2px]"
      />
    );
  }
  return (
    <span
      title={def.label}
      aria-label={def.label}
      className="inline-flex items-center justify-center align-[-0.18em] mx-0.5 px-0.5 rounded-[3px] bg-[#ede7dc] text-[#14161a]"
    >
      <svg
        viewBox={def.viewBox}
        className="h-[1em] w-auto block"
        fill="currentColor"
        aria-hidden="true"
      >
        {def.paths.map((p, idx) => (
          <path key={idx} d={p.d} />
        ))}
      </svg>
    </span>
  );
}

function renderRunChunk(run: TextRun, key: React.Key) {
  if (run.t === 'icon') {
    return <InlineIcon key={key} id={run.id} label={run.label} />;
  }
  const cls = [
    run.bold ? 'font-semibold text-[#f5efe4]' : '',
    run.italic ? 'italic' : '',
  ]
    .filter(Boolean)
    .join(' ');
  return cls ? (
    <span key={key} className={cls}>
      {run.v}
    </span>
  ) : (
    <React.Fragment key={key}>{run.v}</React.Fragment>
  );
}

interface RichRunTextProps {
  runs: TextRun[];
  context: { kind: 'location'; locationId: string } | { kind: 'secret'; secretId: string };
  onNavigate: (target: NavTarget) => void;
  onFinishExploration?: () => void;
  disableLinks?: boolean;
}

export function RichRunText({
  runs,
  context,
  onNavigate,
  onFinishExploration,
  disableLinks,
}: RichRunTextProps) {
  const { campaign } = useCompanionState();

  if (disableLinks) {
    return <>{runs.map((r, i) => renderRunChunk(r, i))}</>;
  }

  const { segments } = parseRunsWithLinks(runs, context, campaign.data);

  return (
    <>
      {segments.map((seg, si) => {
        if (seg.kind === 'link' && seg.target) {
          const target = seg.target;
          return (
            <button
              key={si}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onNavigate(target);
              }}
              className="inline text-left font-semibold text-[#e2b874] underline decoration-[#d4a359]/55 underline-offset-[3px] hover:text-[#f6d9a3] hover:decoration-[#f6d9a3] transition-colors duration-150 cursor-pointer"
            >
              {seg.runs.map((r, ri) => renderRunChunk(r, ri))}
            </button>
          );
        }
        if (seg.kind === 'end' && onFinishExploration) {
          return (
            <button
              key={si}
              type="button"
              title="Terminer l’exploration"
              onClick={(e) => {
                e.stopPropagation();
                onFinishExploration();
              }}
              className="inline text-left font-semibold text-[#e2b874] underline decoration-[#d4a359]/55 underline-offset-[3px] hover:text-[#f6d9a3] hover:decoration-[#f6d9a3] transition-colors duration-150 cursor-pointer"
            >
              {seg.runs.map((r, ri) => renderRunChunk(r, ri))}
            </button>
          );
        }
        return (
          <React.Fragment key={si}>
            {seg.runs.map((r, ri) => renderRunChunk(r, ri))}
          </React.Fragment>
        );
      })}
    </>
  );
}
