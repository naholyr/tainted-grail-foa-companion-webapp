import { useState } from 'react';
import { ArrowRight, Check, Dices, Maximize2, RotateCcw, X } from 'lucide-react';
import { useCompanionState } from '../hooks/useCompanionState';
import type {
  ChoiceItem,
  ChoiceSubitem,
  DialBlock,
  JournalBlock,
  NavTarget,
  TableBlock,
} from '../types/journal';
import { assetUrl } from '../utils/assetUrl';
import { extractStatusMentions, parseRunsWithLinks } from '../utils/textParser';
import { RichRunText } from './RichRunText';

interface BlockRendererProps {
  blocks: JournalBlock[];
  context: { kind: 'location'; locationId: string } | { kind: 'secret'; secretId: string };
  checkedStatuses: Record<string, number[]>;
  onNavigate: (target: NavTarget) => void;
  onFinishExploration: () => void;
  onSetStatusParts: (name: string, parts: number[], add: boolean) => void;
}

function DialWidget({
  block,
  onNavigate,
}: {
  block: DialBlock;
  onNavigate: (target: NavTarget) => void;
}) {
  const { campaign } = useCompanionState();
  const [code, setCode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = code.replace(/\D/g, '');
    if (!cleaned) {
      setErrorMsg('Saisissez le numéro à 3 chiffres obtenu avec vos cadrans.');
      return;
    }
    const normalized = String(Number.parseInt(cleaned, 10));
    if (!campaign.data.secrets[normalized] && !campaign.data.secrets[cleaned]) {
      setErrorMsg(`Le secret ${cleaned} n’existe pas dans le journal d’exploration.`);
      return;
    }
    setErrorMsg('');
    const targetId = campaign.data.secrets[normalized] ? normalized : cleaned;
    onNavigate({ kind: 'secret', secretId: targetId });
  };

  return (
    <div
      className="my-3 rounded-lg border border-white/12 bg-[#16181d] p-4 space-y-3"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="bg-[#efe6d6] rounded-md border border-black/15 p-3 flex justify-center">
        <img
          src={assetUrl(block.src)}
          alt={block.alt}
          referrerPolicy="no-referrer"
          className="max-w-full h-auto max-h-44 object-contain"
        />
      </div>

      <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-3">
        <label className="text-xs text-[#a8a095] font-medium">
          Code déchiffré
        </label>
        <input
          type="text"
          inputMode="numeric"
          maxLength={4}
          value={code}
          onChange={(e) => {
            setCode(e.target.value.replace(/\D/g, ''));
            if (errorMsg) setErrorMsg('');
          }}
          placeholder="ex. 345"
          className="w-28 px-3 py-1.5 rounded-md bg-[#111317] border border-white/15 text-sm font-mono-num text-[#ede7dc] placeholder:text-[#6f685f] focus:border-[#d4a359] focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-md bg-[#d4a359] text-[#14161a] text-xs font-semibold hover:bg-[#e2b874] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Ouvrir le Secret</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </form>

      {errorMsg && (
        <p className="text-xs text-[#e5897d]">{errorMsg}</p>
      )}
    </div>
  );
}

function EncounterCard({ src }: { src: string }) {
  const [zoomed, setZoomed] = useState(false);

  return (
    <div className="my-4">
      <div className="inline-block max-w-sm rounded-lg border border-white/15 bg-[#efe6d6] p-2.5">
        <img
          src={assetUrl(src)}
          alt="Carte Rencontre"
          referrerPolicy="no-referrer"
          className="w-full h-auto rounded-sm block"
        />
        <div className="mt-2 flex items-center justify-between gap-4 px-1 text-xs text-[#3b352c]">
          <span className="font-medium">Rencontre du journal</span>
          <button
            type="button"
            onClick={() => setZoomed(true)}
            className="inline-flex items-center gap-1 font-semibold text-[#1f1c18] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Agrandir</span>
          </button>
        </div>
      </div>

      {zoomed && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setZoomed(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Carte Rencontre agrandie"
        >
          <div
            className="relative max-w-xl w-fit max-h-[92vh] rounded-lg bg-[#efe6d6] p-3 border border-white/20"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomed(false)}
              className="absolute top-2 right-2 z-10 p-2 rounded-md bg-[#111317]/85 text-[#ede7dc] hover:bg-[#111317] cursor-pointer"
              aria-label="Fermer"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={assetUrl(src)}
              alt="Carte Rencontre agrandie"
              referrerPolicy="no-referrer"
              className="max-h-[85vh] w-auto max-w-full mx-auto rounded-sm block object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}

function isRollInRangeLabel(rollNum: number, label: string): boolean {
  const clean = label.trim().replace(/[–—]/g, '-');
  const rangeMatch = clean.match(/^(\d+)\s*-\s*(\d+)$/);
  if (rangeMatch) {
    const lo = Number.parseInt(rangeMatch[1], 10);
    const hi = Number.parseInt(rangeMatch[2], 10);
    return rollNum >= lo && rollNum <= hi;
  }
  const single = Number.parseInt(clean, 10);
  return !Number.isNaN(single) && rollNum === single;
}

function JournalTable({
  table,
  context,
  onNavigate,
}: {
  table: TableBlock;
  context: { kind: 'location'; locationId: string } | { kind: 'secret'; secretId: string };
  onNavigate: (target: NavTarget) => void;
}) {
  const [roll, setRoll] = useState<{ row: number; col: number } | null>(null);
  const isInteractive = table.interactive !== false;
  const locationId = context.kind === 'location' ? context.locationId : '';

  const rollTwoDice = () => {
    const r = Math.floor(Math.random() * 6) + 1;
    const c = Math.floor(Math.random() * 6) + 1;
    setRoll({ row: r, col: c });
  };

  return (
    <div className="my-6 rounded-lg border border-white/12 bg-[#16181d] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-white/10">
        <div>
          <h4 className="font-display text-base font-semibold text-[#ede7dc]">{table.title}</h4>
          {isInteractive && roll && (
            <p className="text-xs text-[#d4a359] mt-0.5 font-mono-num">
              Tirage : ligne {roll.row} · colonne {roll.col}
              {roll.row >= 5 && table.footerRow ? ' — Résultat 5–6' : ''}
            </p>
          )}
        </div>
        {isInteractive && (
          <button
            type="button"
            onClick={rollTwoDice}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-white/15 bg-[#1f2229] text-xs font-medium text-[#ede7dc] hover:border-[#d4a359]/60 hover:text-[#e2b874] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Dices className="w-3.5 h-3.5" />
            <span>Lancer 2 dés</span>
          </button>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-white/10 bg-[#121418]">
              <th
                className={`py-2.5 px-3 text-left text-xs font-medium text-[#8d857b] ${
                  isInteractive ? 'w-14' : 'whitespace-nowrap'
                }`}
              >
                {table.rowHeaderLabel ?? (isInteractive ? 'Dé' : '')}
              </th>
              {table.headers.map((h) => (
                <th
                  key={h}
                  className={
                    isInteractive
                      ? `py-2.5 px-2 text-center font-mono-num text-xs font-semibold ${
                          roll && isRollInRangeLabel(roll.col, h)
                            ? 'text-[#d4a359]'
                            : 'text-[#c9c1b4]'
                        }`
                      : 'py-2.5 px-3 text-left text-xs font-semibold text-[#e2b874]'
                  }
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row) => {
              const rowHit = roll !== null && isRollInRangeLabel(roll.row, row.label);
              return (
                <tr key={row.label} className="border-b border-white/8 last:border-b-0">
                  <td
                    className={`py-2.5 px-3 font-mono-num text-xs font-semibold ${
                      isInteractive
                        ? rowHit
                          ? 'text-[#d4a359]'
                          : 'text-[#a8a095]'
                        : 'text-[#d4a359] align-top'
                    }`}
                  >
                    {row.label}
                  </td>
                  {row.cells.map((cell, ci) => {
                    if (!isInteractive) {
                      return (
                        <td
                          key={ci}
                          className="py-2.5 px-3 text-xs leading-relaxed text-[#dfd8cc] align-top"
                        >
                          {Array.isArray(cell) ? (
                            <RichRunText
                              runs={cell}
                              context={context}
                              onNavigate={onNavigate}
                              disableLinks
                            />
                          ) : (
                            cell
                          )}
                        </td>
                      );
                    }

                    const textCell = typeof cell === 'string' ? cell : '';
                    const match = textCell.match(/(\d+)/);
                    const secId = match ? match[1] : null;
                    const colHeader = table.headers[ci] ?? '';
                    const isHit =
                      roll !== null && rowHit && isRollInRangeLabel(roll.col, colHeader);
                    return (
                      <td key={ci} className="p-1 text-center">
                        {secId && locationId ? (
                          <button
                            type="button"
                            onClick={() =>
                              onNavigate({ kind: 'location', locationId, sectionId: secId })
                            }
                            className={`w-full py-2 px-2 rounded text-xs font-mono-num transition-colors cursor-pointer whitespace-nowrap ${
                              isHit
                                ? 'bg-[#d4a359] text-[#14161a] font-semibold'
                                : 'text-[#e2b874] hover:bg-white/8 hover:text-[#f6d9a3]'
                            }`}
                          >
                            {textCell}
                          </button>
                        ) : Array.isArray(cell) ? (
                          <span className="text-xs text-[#a8a095]">
                            <RichRunText
                              runs={cell}
                              context={context}
                              onNavigate={onNavigate}
                              disableLinks
                            />
                          </span>
                        ) : (
                          <span className="text-xs text-[#a8a095]">{textCell}</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
            {table.footerRow && (
              <tr className={roll && roll.row >= 5 ? 'bg-[#d4a359]/12' : 'bg-[#121418]/60'}>
                <td className="py-3 px-3 font-mono-num text-xs font-semibold text-[#d4a359] align-top whitespace-nowrap">
                  {table.footerRow.label}
                </td>
                <td
                  colSpan={table.headers.length}
                  className="py-3 px-3 text-xs leading-relaxed text-[#d7d0c4]"
                >
                  {table.footerRow.text}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StatusHints({
  mentions,
  onSetStatusParts,
}: {
  mentions: ReturnType<typeof extractStatusMentions>;
  onSetStatusParts: (name: string, parts: number[], add: boolean) => void;
}) {
  if (mentions.length === 0) return null;

  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
      {mentions.map((m, idx) => {
        const partLabel = m.detail
          ? ` (${m.detail})`
          : m.parts.length > 0
            ? ` (partie ${m.parts.join(', ')})`
            : '';
        if (m.mode === 'gain') {
          const partsToAdd = m.parts.length > 0 ? m.parts : [1];
          return (
            <button
              key={idx}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSetStatusParts(m.name, partsToAdd, true);
              }}
              className="inline-flex items-center gap-1.5 text-[#e2b874] hover:text-[#f6d9a3] underline decoration-[#d4a359]/45 underline-offset-2 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Cocher « {m.name} »{partLabel}</span>
            </button>
          );
        }
        if (m.mode === 'lose') {
          const partsToRemove = m.parts.length > 0 ? m.parts : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
          return (
            <button
              key={idx}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSetStatusParts(m.name, partsToRemove, false);
              }}
              className="inline-flex items-center gap-1.5 text-[#e5897d] hover:text-[#f3aca2] underline underline-offset-2 cursor-pointer"
            >
              <span>Retirer « {m.name} »{partLabel}</span>
            </button>
          );
        }
        return (
          <span
            key={idx}
            className={m.satisfied ? 'text-[#89c997]' : 'text-[#a8a095]'}
          >
            {m.satisfied ? 'Condition remplie' : 'Condition non remplie'} · « {m.name} »{partLabel}
            {m.mode === 'forbid' ? ' (ne pas posséder)' : ''}
          </span>
        );
      })}
    </div>
  );
}

function SubChoiceRow({
  sub,
  context,
  checkedStatuses,
  onNavigate,
  onFinishExploration,
  onSetStatusParts,
}: {
  sub: ChoiceSubitem;
  context: { kind: 'location'; locationId: string } | { kind: 'secret'; secretId: string };
  checkedStatuses: Record<string, number[]>;
  onNavigate: (target: NavTarget) => void;
  onFinishExploration: () => void;
  onSetStatusParts: (name: string, parts: number[], add: boolean) => void;
}) {
  const { campaign } = useCompanionState();
  const { primaryTarget, isEndOfExploration } = parseRunsWithLinks(
    sub.runs,
    context,
    campaign.data
  );
  const mentions = extractStatusMentions(sub.runs, checkedStatuses, campaign.data);
  const hasFailedCondition = mentions.some((m) => m.satisfied === false);
  const clickable = Boolean(primaryTarget || isEndOfExploration);

  const handleAction = () => {
    if (primaryTarget) {
      onNavigate(primaryTarget);
    } else if (isEndOfExploration) {
      onFinishExploration();
    }
  };

  const handleRowClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!clickable) return;
    if ((e.target as HTMLElement).closest('button, input, a, form, select, textarea')) return;
    handleAction();
  };

  return (
    <li
      className={`rounded-md border transition-colors duration-150 ${
        hasFailedCondition
          ? 'border-white/8 bg-[#121419] opacity-75'
          : clickable
            ? 'border-white/10 bg-[#14161b] hover:border-[#d4a359]/45'
            : 'border-white/8 bg-[#14161b]/70'
      }`}
    >
      <div
        onClick={handleRowClick}
        className={`px-3.5 py-2.5 flex items-start justify-between gap-3 ${
          clickable ? 'cursor-pointer group/sub' : ''
        }`}
      >
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="text-[15px] leading-[1.6] text-[#dfd8cc]">
            <RichRunText
              runs={sub.runs}
              context={context}
              onNavigate={onNavigate}
              onFinishExploration={primaryTarget ? onFinishExploration : undefined}
            />
          </div>
          <StatusHints mentions={mentions} onSetStatusParts={onSetStatusParts} />
          {sub.dial && <DialWidget block={sub.dial} onNavigate={onNavigate} />}
        </div>

        {clickable && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleAction();
            }}
            className="shrink-0 mt-0.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-white/15 bg-[#1f2229] text-xs font-medium text-[#e2b874] group-hover/sub:border-[#d4a359] group-hover/sub:bg-[#d4a359] group-hover/sub:text-[#14161a] transition-colors duration-150 whitespace-nowrap cursor-pointer"
          >
            {primaryTarget ? (
              <>
                <span>Choisir</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Terminer</span>
              </>
            )}
          </button>
        )}
      </div>
    </li>
  );
}

function ChoiceRow({
  item,
  context,
  checkedStatuses,
  onNavigate,
  onFinishExploration,
  onSetStatusParts,
}: {
  item: ChoiceItem;
  context: { kind: 'location'; locationId: string } | { kind: 'secret'; secretId: string };
  checkedStatuses: Record<string, number[]>;
  onNavigate: (target: NavTarget) => void;
  onFinishExploration: () => void;
  onSetStatusParts: (name: string, parts: number[], add: boolean) => void;
}) {
  const { campaign } = useCompanionState();
  const { primaryTarget, isEndOfExploration } = parseRunsWithLinks(
    item.runs,
    context,
    campaign.data
  );
  const mentions = extractStatusMentions(item.runs, checkedStatuses, campaign.data);
  const hasFailedCondition = mentions.some((m) => m.satisfied === false);

  const hasActionableSubitems = Boolean(
    item.subitems?.some((sub) => {
      const parsed = parseRunsWithLinks(sub.runs, context, campaign.data);
      return Boolean(parsed.primaryTarget || parsed.isEndOfExploration || sub.dial);
    })
  );

  const handleAction = () => {
    if (primaryTarget) {
      onNavigate(primaryTarget);
    } else if (isEndOfExploration) {
      onFinishExploration();
    }
  };

  const clickable = Boolean((primaryTarget || isEndOfExploration) && !hasActionableSubitems);

  const handleRowClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!clickable) return;
    if ((e.target as HTMLElement).closest('button, input, a, form, select, textarea')) return;
    handleAction();
  };

  return (
    <li
      className={`rounded-lg border transition-colors duration-150 ${
        hasFailedCondition
          ? 'border-white/8 bg-[#15171c] opacity-75'
          : clickable
            ? 'border-white/12 bg-[#181b21] hover:border-[#d4a359]/45'
            : 'border-white/12 bg-[#181b21]'
      }`}
    >
      <div
        onClick={handleRowClick}
        className={`p-4 flex items-start justify-between gap-4 ${
          clickable ? 'cursor-pointer group' : ''
        }`}
      >
        <div className="min-w-0 flex-1 space-y-2">
          <div className="text-[15.5px] leading-[1.65] text-[#ede7dc]">
            <RichRunText
              runs={item.runs}
              context={context}
              onNavigate={onNavigate}
              onFinishExploration={primaryTarget ? onFinishExploration : undefined}
            />
          </div>

          <StatusHints mentions={mentions} onSetStatusParts={onSetStatusParts} />

          {item.subitems && item.subitems.length > 0 && (
            <ul className="mt-3 space-y-2 list-none p-0">
              {item.subitems.map((sub, si) => (
                <SubChoiceRow
                  key={si}
                  sub={sub}
                  context={context}
                  checkedStatuses={checkedStatuses}
                  onNavigate={onNavigate}
                  onFinishExploration={onFinishExploration}
                  onSetStatusParts={onSetStatusParts}
                />
              ))}
            </ul>
          )}

          {item.dial && <DialWidget block={item.dial} onNavigate={onNavigate} />}
        </div>

        {clickable && (
          <button
            type="button"
            onClick={handleAction}
            className="shrink-0 mt-0.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-white/15 bg-[#1f2229] text-xs font-medium text-[#e2b874] group-hover:border-[#d4a359] group-hover:bg-[#d4a359] group-hover:text-[#14161a] transition-colors duration-150 whitespace-nowrap cursor-pointer"
          >
            {primaryTarget ? (
              <>
                <span>Choisir</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Terminer</span>
              </>
            )}
          </button>
        )}
      </div>
    </li>
  );
}

export function BlockRenderer({
  blocks,
  context,
  checkedStatuses,
  onNavigate,
  onFinishExploration,
  onSetStatusParts,
}: BlockRendererProps) {
  const { campaign } = useCompanionState();

  return (
    <div className="space-y-4">
      {blocks.map((block, idx) => {
        if (block.type === 'subheading') {
          return (
            <h3
              key={idx}
              className="pt-3 font-display text-lg font-semibold text-[#e2b874] tracking-wide"
            >
              {block.text}
            </h3>
          );
        }

        if (block.type === 'paragraph') {
          const allItalic = block.runs.every((r) => r.t === 'icon' || r.italic);
          const mentions = extractStatusMentions(block.runs, checkedStatuses, campaign.data);
          return (
            <div key={idx}>
              <p
                className={`text-[16px] leading-[1.72] ${
                  allItalic ? 'text-[#dfd8cc]' : 'text-[#ede7dc]'
                }`}
              >
                <RichRunText
                  runs={block.runs}
                  context={context}
                  onNavigate={onNavigate}
                  onFinishExploration={onFinishExploration}
                />
              </p>
              <StatusHints mentions={mentions} onSetStatusParts={onSetStatusParts} />
            </div>
          );
        }

        if (block.type === 'choices') {
          return (
            <ul key={idx} className="space-y-2.5 my-4 list-none p-0">
              {block.items.map((item, ci) => (
                <ChoiceRow
                  key={ci}
                  item={item}
                  context={context}
                  checkedStatuses={checkedStatuses}
                  onNavigate={onNavigate}
                  onFinishExploration={onFinishExploration}
                  onSetStatusParts={onSetStatusParts}
                />
              ))}
            </ul>
          );
        }

        if (block.type === 'dial') {
          return <DialWidget key={idx} block={block} onNavigate={onNavigate} />;
        }

        if (block.type === 'encounter') {
          return <EncounterCard key={idx} src={block.src} />;
        }

        if (block.type === 'table') {
          return (
            <JournalTable
              key={idx}
              table={block}
              context={context}
              onNavigate={onNavigate}
            />
          );
        }

        return null;
      })}
    </div>
  );
}
