import { JOURNAL_DATA } from '../data/journalData.js';
import type { JournalData, NavTarget, StatusDefinition, TextRun } from '../types/journal';

export interface ParsedSegment {
  kind: 'runs' | 'link' | 'end';
  runs: TextRun[];
  target?: NavTarget;
  label?: string;
}

export interface StatusMention {
  name: string;
  parts: number[]; // empty = any part ("au moins une partie" or 1-part status)
  partLogic?: 'all' | 'any';
  mode: 'gain' | 'lose' | 'require' | 'forbid';
  satisfied: boolean | null; // null for gain/lose actions
  detail?: string;
}

export function normalizeStatusKey(name: string): string {
  return name
    .replace(/\s+/g, ' ')
    .replace(/([a-zàâäéèêëîïôöùûüçœ])-\s+([a-zàâäéèêëîïôöùûüçœ])/gi, '$1$2')
    .replace(/[’']/g, '’')
    .replace(/[\s.,;:!?]+$/g, '')
    .trim()
    .toLowerCase();
}

const KNOWN_STATUS_MAP_CACHE = new WeakMap<JournalData, Map<string, StatusDefinition>>();

function getKnownStatusMap(journalData: JournalData): Map<string, StatusDefinition> {
  let map = KNOWN_STATUS_MAP_CACHE.get(journalData);
  if (!map) {
    map = new Map<string, StatusDefinition>();
    for (const st of journalData.statuses) {
      map.set(normalizeStatusKey(st.name), st);
    }
    KNOWN_STATUS_MAP_CACHE.set(journalData, map);
  }
  return map;
}

export function resolveEntryTarget(
  entryId: string,
  context: { kind: 'location'; locationId: string } | { kind: 'secret'; secretId: string },
  explicitBook?: 'secret' | string,
  journalData: JournalData = JOURNAL_DATA
): NavTarget {
  if (explicitBook === 'secret') {
    return { kind: 'secret', secretId: entryId };
  }
  if (explicitBook && journalData.locations[explicitBook]) {
    return { kind: 'location', locationId: explicitBook, sectionId: entryId };
  }
  if (context.kind === 'location') {
    const loc = journalData.locations[context.locationId];
    if (loc && loc.sections[entryId]) {
      return { kind: 'location', locationId: context.locationId, sectionId: entryId };
    }
  }
  if (journalData.secrets[entryId]) {
    return { kind: 'secret', secretId: entryId };
  }
  if (context.kind === 'location') {
    return { kind: 'location', locationId: context.locationId, sectionId: entryId };
  }
  return { kind: 'secret', secretId: entryId };
}

export function normalizeLocationInitialTarget(
  locationId: string,
  journalData: JournalData = JOURNAL_DATA
): NavTarget {
  const loc = journalData.locations[locationId];
  if (loc && loc.intro.length === 0 && loc.sections['1']) {
    return { kind: 'location', locationId, sectionId: '1' };
  }
  return { kind: 'location', locationId, sectionId: null };
}

interface RawMatch {
  start: number;
  end: number;
  kind: 'link' | 'end';
  target?: NavTarget;
  isEntryAction?: boolean;
}

export function parseRunsWithLinks(
  runs: TextRun[],
  context: { kind: 'location'; locationId: string } | { kind: 'secret'; secretId: string },
  journalData: JournalData = JOURNAL_DATA
): { segments: ParsedSegment[]; primaryTarget: NavTarget | null; isEndOfExploration: boolean } {
  let fullText = '';
  const runSpans: Array<{ run: TextRun; start: number; end: number }> = [];

  for (const r of runs) {
    const start = fullText.length;
    const chunk = r.t === 'icon' ? '\uFFFC' : r.v;
    fullText += chunk;
    runSpans.push({ run: r, start, end: fullText.length });
  }

  const matches: RawMatch[] = [];
  const occupy = (start: number, end: number) =>
    matches.some((m) => !(end <= m.start || start >= m.end));

  // 1. Cross-location "entrée X du/dans le lieu Y", "entrée X du journal d'exploration du lieu Y",
  //    "entrée X de « Nom » dans le journal d'exploration (lieu Y)", or "entrée X du Journal du Nom (Y)"
  const crossLocRe =
    /l[’']entrée\s+(\d+)\s+(?:(?:du\s+(?:journal(?:\s+d[’']exploration)?\s+du\s+)?|dans\s+le\s+)lieu\s+(\d{3})|(?:du\s+journal(?:\s+d[’']exploration)?\s+(?:du|de|de\s+la|des|de\s+l[’'])\s+|de\s+)[^().\n]{2,65}\((?:lieu\s+)?(\d{3})\))/gi;
  for (const m of fullText.matchAll(crossLocRe)) {
    const start = m.index ?? 0;
    const end = start + m[0].length;
    const entryId = m[1];
    const locId = m[2] || m[3];
    if (locId && journalData.locations[locId] && !occupy(start, end)) {
      matches.push({
        start,
        end,
        kind: 'link',
        target: { kind: 'location', locationId: locId, sectionId: entryId },
        isEntryAction: true,
      });
    }
  }

  // 2. Explicit book of secrets: "l'entrée X du/de livre(s) des secrets"
  const secretBookRe = /l[’']entrée\s+(\d+)\s+(?:du|de)\s+livres?\s+des\s+secrets/gi;
  for (const m of fullText.matchAll(secretBookRe)) {
    const start = m.index ?? 0;
    const end = start + m[0].length;
    if (!occupy(start, end)) {
      matches.push({
        start,
        end,
        kind: 'link',
        target: { kind: 'secret', secretId: m[1] },
        isEntryAction: true,
      });
    }
  }

  // 2b. Self-journal location entry reference: "l'entrée 390 de ce journal d'exploration"
  const journalLocEntryRe = /l[’']entrée\s+(\d{3})\s+de\s+ce\s+journal\s+d[’']exploration/gi;
  for (const m of fullText.matchAll(journalLocEntryRe)) {
    const start = m.index ?? 0;
    const end = start + m[0].length;
    const locId = m[1];
    if (journalData.locations[locId] && !occupy(start, end)) {
      matches.push({
        start,
        end,
        kind: 'link',
        target: normalizeLocationInitialTarget(locId, journalData),
        isEntryAction: true,
      });
    }
  }

  // 3. Standard "l'entrée X"
  const entryRe = /l[’']entrée\s+(\d+)/gi;
  for (const m of fullText.matchAll(entryRe)) {
    const start = m.index ?? 0;
    const end = start + m[0].length;
    if (!occupy(start, end)) {
      matches.push({
        start,
        end,
        kind: 'link',
        target: resolveEntryTarget(m[1], context, undefined, journalData),
        isEntryAction: true,
      });
    }
  }

  // 4. Location references: "lieu 121", "Lieu 209"
  const lieuRe = /\blieu\s+(\d{3})\b/gi;
  for (const m of fullText.matchAll(lieuRe)) {
    const start = m.index ?? 0;
    const end = start + m[0].length;
    const locId = m[1];
    if (journalData.locations[locId] && !occupy(start, end)) {
      matches.push({
        start,
        end,
        kind: 'link',
        target: normalizeLocationInitialTarget(locId, journalData),
      });
    }
  }

  // 5. End of exploration action: "fin de l'exploration"
  const endRe = /\bfin\s+de\s+l[’']exploration\b/gi;
  for (const m of fullText.matchAll(endRe)) {
    const start = m.index ?? 0;
    const end = start + m[0].length;
    if (!occupy(start, end)) {
      matches.push({ start, end, kind: 'end' });
    }
  }

  matches.sort((a, b) => a.start - b.start);

  const sliceRuns = (s: number, e: number): TextRun[] => {
    const res: TextRun[] = [];
    for (const span of runSpans) {
      if (span.end <= s || span.start >= e) continue;
      if (span.run.t === 'icon') {
        res.push(span.run);
      } else {
        const localStart = Math.max(0, s - span.start);
        const localEnd = Math.min(span.run.v.length, e - span.start);
        const piece = span.run.v.slice(localStart, localEnd);
        if (piece.length > 0) {
          res.push({ ...span.run, v: piece });
        }
      }
    }
    return res;
  };

  const segments: ParsedSegment[] = [];
  let cursor = 0;
  for (const m of matches) {
    if (m.start > cursor) {
      const before = sliceRuns(cursor, m.start);
      if (before.length > 0) segments.push({ kind: 'runs', runs: before });
    }
    const segRuns = sliceRuns(m.start, m.end);
    if (segRuns.length > 0) {
      segments.push({ kind: m.kind, runs: segRuns, target: m.target });
    }
    cursor = m.end;
  }
  if (cursor < fullText.length) {
    const tail = sliceRuns(cursor, fullText.length);
    if (tail.length > 0) segments.push({ kind: 'runs', runs: tail });
  }

  const isEndOfExploration =
    matches.some((m) => m.kind === 'end') || /fin\s+de\s+l[’']exploration/i.test(fullText);
  const linkMatches = matches.filter(
    (m): m is RawMatch & { target: NavTarget } => m.kind === 'link' && Boolean(m.target)
  );
  const entryActionMatches = linkMatches.filter((m) => m.isEntryAction);
  const candidateMatches = entryActionMatches.length > 0 ? entryActionMatches : linkMatches;
  const targetKey = (t: NavTarget) =>
    t.kind === 'secret' ? `s:${t.secretId}` : `l:${t.locationId}:${t.sectionId ?? ''}`;
  const uniqueTargets = Array.from(
    new Map(candidateMatches.map((m) => [targetKey(m.target), m.target])).values()
  );
  const primaryTarget = uniqueTargets.length === 1 ? uniqueTargets[0] : null;

  return { segments, primaryTarget, isEndOfExploration };
}

const FRENCH_NUMBERS: Record<string, number> = {
  un: 1,
  une: 1,
  deux: 2,
  trois: 3,
  quatre: 4,
  cinq: 5,
  six: 6,
  sept: 7,
  huit: 8,
  neuf: 9,
  dix: 10,
  onze: 11,
  douze: 12,
};

const NUM_TOKEN_PATTERN = '(?:\\d+|un(?:e)?|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze)';

function parseCountToken(token: string): number | undefined {
  const lower = token.toLowerCase();
  if (/^\d+$/.test(lower)) {
    const n = Number.parseInt(lower, 10);
    return Number.isNaN(n) ? undefined : n;
  }
  return FRENCH_NUMBERS[lower];
}

function extractPartNums(text: string): number[] {
  const nums: number[] = [];
  const seen = new Set<number>();
  const addNum = (n: number) => {
    if (!Number.isNaN(n) && n >= 1 && n <= 12 && !seen.has(n)) {
      seen.add(n);
      nums.push(n);
    }
  };

  // Ordinal forms: "1re", "2e", "3ème"
  const partRe = /(\d+)(?:re|ere|e|ème)\b/gi;
  for (const pm of text.matchAll(partRe)) {
    addNum(Number.parseInt(pm[1], 10));
  }

  // Cardinal lists after "partie(s)": "les parties 2 ou 3", "les parties 1 et 5"
  const cardinalListRe = /\bparties?\s+(\d+(?:\s*(?:,|ou|et|ni)\s*\d+)*)\b/gi;
  for (const cm of text.matchAll(cardinalListRe)) {
    for (const dm of cm[1].matchAll(/\d+/g)) {
      addNum(Number.parseInt(dm[0], 10));
    }
  }

  return nums;
}

function detectPartLogic(text: string, partNums: number[]): 'all' | 'any' {
  if (partNums.length <= 1) return 'all';
  const firstPartIdx = text.search(
    /(?:\d+(?:re|ere|e|ème)\b|\bparties?\s+\d+)/i
  );
  const partSpan = firstPartIdx >= 0 ? text.slice(firstPartIdx) : text;
  if (/\b(?:ou|soit)\b/i.test(partSpan) || /\bsoit\b/i.test(text)) {
    return 'any';
  }
  return 'all';
}

function formatPartsDetail(parts: number[], logic: 'all' | 'any', mode: StatusMention['mode']): string | undefined {
  if (parts.length <= 1) return undefined;
  const word = 'parties';
  if (parts.length === 2) {
    if (mode === 'forbid') return `${word} ${parts[0]} et ${parts[1]}`;
    return `${word} ${parts[0]} ${logic === 'any' ? 'ou' : 'et'} ${parts[1]}`;
  }
  const head = parts.slice(0, -1).join(', ');
  const sep = mode === 'forbid' ? ' et ' : logic === 'any' ? ' ou ' : ' et ';
  return `${word} ${head}${sep}${parts[parts.length - 1]}`;
}

interface CountConstraint {
  minCount?: number;
  maxCount?: number;
  exactCount?: number;
  allCount?: number;
  detail?: string;
}

function pluralPartie(n: number): string {
  return `partie${n > 1 ? 's' : ''}`;
}

function extractCountConstraint(text: string, totalParts?: number): CountConstraint {
  // "au moins la 1re partie" is a specific ordinal part, not a count
  if (/\bau\s+moins\s+la\s+\d+(?:re|ere|e|ème)\b/i.test(text)) {
    return {};
  }

  const exactMatch = text.match(new RegExp(`\\bexactement\\s+(${NUM_TOKEN_PATTERN})\\s+parties?\\b`, 'i'));
  if (exactMatch) {
    const n = parseCountToken(exactMatch[1]);
    if (n !== undefined) {
      return { exactCount: n, detail: `exactement ${n} ${pluralPartie(n)}` };
    }
  }

  const minMatch = text.match(new RegExp(`\\bau\\s+moins\\s+(${NUM_TOKEN_PATTERN})\\s+parties?\\b`, 'i'));
  if (minMatch) {
    const n = parseCountToken(minMatch[1]);
    if (n !== undefined) {
      return { minCount: n, detail: `au moins ${n} ${pluralPartie(n)}` };
    }
  }

  const orMoreMatch = text.match(new RegExp(`\\b(${NUM_TOKEN_PATTERN})\\s+parties?\\s+ou\\s+plus\\b`, 'i'));
  if (orMoreMatch) {
    const n = parseCountToken(orMoreMatch[1]);
    if (n !== undefined) {
      return { minCount: n, detail: `au moins ${n} ${pluralPartie(n)}` };
    }
  }

  const moreThanMatch = text.match(new RegExp(`\\bplus\\s+de\\s+(${NUM_TOKEN_PATTERN})\\s+parties?\\b`, 'i'));
  if (moreThanMatch) {
    const n = parseCountToken(moreThanMatch[1]);
    if (n !== undefined) {
      return { minCount: n + 1, detail: `plus de ${n} ${pluralPartie(n)}` };
    }
  }

  const orLessMatch = text.match(new RegExp(`\\b(${NUM_TOKEN_PATTERN})\\s+parties?\\s+ou\\s+moins\\b`, 'i'));
  if (orLessMatch) {
    const n = parseCountToken(orLessMatch[1]);
    if (n !== undefined) {
      return { maxCount: n, detail: `au plus ${n} ${pluralPartie(n)}` };
    }
  }

  const lessThanMatch = text.match(new RegExp(`\\bmoins\\s+de\\s+(${NUM_TOKEN_PATTERN})\\s+parties?\\b`, 'i'));
  if (lessThanMatch) {
    const n = parseCountToken(lessThanMatch[1]);
    if (n !== undefined) {
      return { maxCount: n - 1, detail: `moins de ${n} ${pluralPartie(n)}` };
    }
  }

  if (/\b(?:n[’']importe\s+quelle\s+partie|une\s+ou\s+plusieurs\s+parties?)\b/i.test(text)) {
    return { minCount: 1, detail: 'au moins 1 partie' };
  }

  if (/\btoutes\s+les\s+parties(?:\s+restantes)?\b/i.test(text)) {
    return {
      allCount: totalParts,
      detail: 'toutes les parties',
    };
  }

  const allMatch = text.match(/\bles\s+(\d+)\s+parties?\b/i);
  if (allMatch) {
    const n = Number.parseInt(allMatch[1], 10);
    if (!Number.isNaN(n)) {
      return { allCount: n, detail: `toutes les ${n} parties` };
    }
  }

  // Plain "3 parties" in "Si vous avez 3 parties du statut ..."
  const plainMatch = text.match(
    new RegExp(`\\b(?:avez|possédez|coché|requiert)\\s+(${NUM_TOKEN_PATTERN})\\s+parties?\\b`, 'i')
  );
  if (plainMatch) {
    const n = parseCountToken(plainMatch[1]);
    if (n !== undefined) {
      return { minCount: n, detail: `au moins ${n} ${pluralPartie(n)}` };
    }
  }

  return {};
}

const FORBID_RE =
  /(?:\bn[’'](?:avez|a|ont|possédez)\s+(?:pas|aucun(?:e)?|ni)\b|\bne\s+(?:pas|devez\s+pas|doivent\s+pas)\s+avoir\b|\bsans\s+avoir\b|\bni\s+(?:la|le|l[’']|\d))/i;

const GAIN_RE = /\b(?:gagne[rz]?|obtenez|cochez)\b/i;
const LOSE_RE = /\b(?:perdez|retirez|effacez)\b/i;

const NON_CONDITION_PREFIX_RE =
  /(?:pour\s+chaque\s+partie\s+du\s*$|pour\s+chacune\s+des\s+parties\s+du\s*$|nombre\s+de\s+parties\s+du\s*$|de\s+plus\s+que\s+de\s+parties\s+du\s*$|omis\s+de\s+cocher\s+)/i;

function narrowToActiveClause(prefix: string): string {
  // Narrow past an earlier unrelated clause when a new subject/action introduces the status itself,
  // e.g. "si vous n’avez pas les cartes Secret 1 ou 8 ET que vous avez la 7e partie du"
  // or   "Si vous n’avez pas la 7e partie du statut « X », gagnez 4 Rich et la 7e partie du"
  let narrowed = prefix;

  const clauseBoundaryRe =
    /(?:[,;–—(]|\b(?:et|mais|puis|ensuite|alors)\b)\s*((?:(?:que|si)\s+(?:vous|ils|elles|on)\s+(?:n[’'])?(?:avez|a|ont|possédez)\b|vous\s+(?:n[’'])?(?:avez|possédez)\b|(?:seulement\s+)?si\s+vous\b|gagne[rz]?\b|obtenez\b|cochez\b|perdez\b|retirez\b|effacez\b|requiert\b))/gi;

  let lastStart = -1;
  for (const m of prefix.matchAll(clauseBoundaryRe)) {
    const startOfInner = (m.index ?? 0) + m[0].length - m[1].length;
    lastStart = startOfInner;
  }
  if (lastStart > 0) {
    narrowed = prefix.slice(lastStart);
  }
  return narrowed;
}

function splitCombinedSameStatusPrefix(
  prefix: string
): Array<{ text: string; forcedMode: 'require' | 'forbid' }> | null {
  // 1. "si vous avez la 1re partie, mais pas la 2e du"
  const maisPasMatch = prefix.match(/^(.*?),\s*mais\s+pas\s+(.+)$/i);
  if (maisPasMatch) {
    const leftParts = extractPartNums(maisPasMatch[1]);
    const rightParts = extractPartNums(maisPasMatch[2]);
    if (leftParts.length > 0 && rightParts.length > 0) {
      return [
        { text: maisPasMatch[1], forcedMode: 'require' },
        { text: maisPasMatch[2], forcedMode: 'forbid' },
      ];
    }
  }

  // 2. "si vous avez la 1re partie et que vous n’avez pas la 2e partie du"
  //    or "si vous avez la 1re partie et n’avez pas la 2e partie du"
  const posThenNegMatch = prefix.match(
    /^(.*?)(?:,?\s*\bet\s+(?:(?:que|si)\s+(?:vous|ils|elles|on)\s+)?n[’'](?:avez|a|ont|possédez)\s+(?:pas|aucun(?:e)?)\s+)(.+)$/i
  );
  if (posThenNegMatch) {
    const leftText = posThenNegMatch[1];
    const rightText = posThenNegMatch[2];
    if (extractPartNums(leftText).length > 0 && extractPartNums(rightText).length > 0) {
      return [
        { text: leftText, forcedMode: 'require' },
        { text: rightText, forcedMode: 'forbid' },
      ];
    }
  }

  // 3. "si vous n’avez pas la 2e partie et que vous avez la 1re partie du"
  const negThenPosMatch = prefix.match(
    /^(.*?)(?:,?\s*\bet\s+(?:(?:que|si)\s+(?:vous|ils|elles|on)\s+)(?:avez|a|ont|possédez)\s+)(.+)$/i
  );
  if (negThenPosMatch) {
    const leftText = negThenPosMatch[1];
    const rightText = negThenPosMatch[2];
    if (
      FORBID_RE.test(leftText) &&
      extractPartNums(leftText).length > 0 &&
      extractPartNums(rightText).length > 0
    ) {
      return [
        { text: leftText, forcedMode: 'forbid' },
        { text: rightText, forcedMode: 'require' },
      ];
    }
  }

  return null;
}

export function extractStatusMentions(
  runs: TextRun[],
  checkedStatuses: Record<string, number[]>,
  journalData: JournalData = JOURNAL_DATA
): StatusMention[] {
  const fullText = runs.map((r) => (r.t === 'icon' ? ' ' : r.v)).join('');
  if (!/statut/i.test(fullText)) return [];

  const knownStatusMap = getKnownStatusMap(journalData);
  const mentions: StatusMention[] = [];
  const seen = new Set<string>();

  // Match explicit `statut(s) « Name »` (including typo missing closing `»` before `)`)
  // and anaphoric `de ce (même)? statut`
  const tokenRe =
    /([^.;:!?\n]{0,140}?)(?:statuts?\s*(?:suivants?\s*:\s*)?«\s*([^»)\n]+?)(?:\s*»|\s*(?=\)))|de\s+ce\s+(?:même\s+)?statut\b)/gi;

  const resolveStatus = (rawName: string): { canonicalName: string; totalParts?: number } => {
    const cleaned = rawName.replace(/\s+/g, ' ').trim();
    const def = knownStatusMap.get(normalizeStatusKey(cleaned));
    return {
      canonicalName: def ? def.name : cleaned,
      totalParts: def?.parts,
    };
  };

  const pushMention = (
    canonicalName: string,
    mode: StatusMention['mode'],
    partNums: number[],
    partLogic: 'all' | 'any',
    checked: number[],
    count: CountConstraint = {},
    explicitDetail?: string
  ) => {
    let satisfied: boolean | null = null;
    if (mode === 'require') {
      if (count.exactCount !== undefined) {
        satisfied = checked.length === count.exactCount;
      } else if (count.minCount !== undefined) {
        satisfied = checked.length >= count.minCount;
      } else if (count.maxCount !== undefined) {
        satisfied = checked.length <= count.maxCount;
      } else if (count.allCount !== undefined) {
        satisfied = checked.length >= count.allCount;
      } else if (partNums.length > 0) {
        satisfied =
          partLogic === 'any'
            ? partNums.some((p) => checked.includes(p))
            : partNums.every((p) => checked.includes(p));
      } else {
        satisfied = checked.length > 0;
      }
    } else if (mode === 'forbid') {
      if (count.allCount !== undefined) {
        satisfied = checked.length < count.allCount;
      } else if (partNums.length > 0) {
        satisfied = partNums.every((p) => !checked.includes(p));
      } else {
        satisfied = checked.length === 0;
      }
    }

    const detail =
      explicitDetail ?? count.detail ?? formatPartsDetail(partNums, partLogic, mode);
    const dedupKey = `${mode}:${canonicalName}:${partNums.join(',')}:${partLogic}:${count.minCount ?? ''}:${count.maxCount ?? ''}:${count.exactCount ?? ''}:${count.allCount ?? ''}`;
    if (!seen.has(dedupKey)) {
      seen.add(dedupKey);
      mentions.push({
        name: canonicalName,
        parts: partNums,
        partLogic: partNums.length > 1 ? partLogic : undefined,
        mode,
        satisfied,
        detail,
      });
    }
  };

  interface PendingClauseSpec {
    mode: StatusMention['mode'];
    partNums: number[];
    partLogic: 'all' | 'any';
    count: CountConstraint;
  }

  let lastStatusName: string | null = null;
  let lastClauseSpecs: PendingClauseSpec[] = [];
  let prevMatchEnd = 0;

  for (const m of fullText.matchAll(tokenRe)) {
    const rawPrefix = m[1] || '';
    const rawName = m[2];
    const isAnaphora = rawName === undefined;
    const matchIndex = m.index ?? 0;
    const matchEnd = matchIndex + m[0].length;

    if (/[.!?]/.test(fullText.slice(prevMatchEnd, matchIndex))) {
      lastClauseSpecs = [];
    }
    prevMatchEnd = matchEnd;

    // Ignore descriptive multipliers / non-condition mentions
    if (NON_CONDITION_PREFIX_RE.test(rawPrefix)) continue;

    // Skip "omis de cocher ..." anywhere in the preceding clause
    if (/\bomis\s+de\s+cocher\b/i.test(rawPrefix)) continue;

    const targetName = isAnaphora ? lastStatusName : rawName;
    if (!targetName) continue;

    const { canonicalName, totalParts } = resolveStatus(targetName);
    const checked = checkedStatuses[canonicalName] || [];

    // Also collect any chained status names right after `statut(s) « A » ou « B »`
    const targetNames: Array<{ canonicalName: string; totalParts?: number }> = [
      { canonicalName, totalParts },
    ];
    if (!isAnaphora) {
      const tail = fullText.slice(matchEnd);
      const chainedRe = /^\s*(?:ou|et|ni)\s*«\s*([^»)\n]+?)\s*»/gi;
      let cursor = 0;
      while (cursor < tail.length) {
        chainedRe.lastIndex = cursor;
        const cm = chainedRe.exec(tail);
        if (!cm || cm.index !== cursor) break;
        targetNames.push(resolveStatus(cm[1]));
        cursor = cm.index + cm[0].length;
      }
      lastStatusName = targetNames[targetNames.length - 1].canonicalName;
    }

    // Check combined require + forbid on the same status
    const splitClauses = splitCombinedSameStatusPrefix(rawPrefix);
    if (splitClauses) {
      const specs: PendingClauseSpec[] = splitClauses.map((part) => {
        const pNums = extractPartNums(part.text);
        const pLogic = detectPartLogic(part.text, pNums);
        return { mode: part.forcedMode, partNums: pNums, partLogic: pLogic, count: {} };
      });
      for (const spec of specs) {
        for (const t of targetNames) {
          pushMention(
            t.canonicalName,
            spec.mode,
            spec.partNums,
            spec.partLogic,
            checkedStatuses[t.canonicalName] || [],
            spec.count
          );
        }
      }
      lastClauseSpecs = specs;
      continue;
    }

    // If prefix is just a short connector like " ou du " / " et du " after another `statut « ... »`,
    // inherit the preceding status clause specs.
    const isShortConnector = /^\s*(?:ou|et|ni)\s+(?:du|de\s+la|des)\s*$/i.test(rawPrefix);
    if (isShortConnector && lastClauseSpecs.length > 0) {
      for (const spec of lastClauseSpecs) {
        for (const t of targetNames) {
          pushMention(
            t.canonicalName,
            spec.mode,
            spec.partNums,
            spec.partLogic,
            checkedStatuses[t.canonicalName] || [],
            spec.count
          );
        }
      }
      continue;
    }

    const activePrefix = narrowToActiveClause(rawPrefix);
    const partNums = extractPartNums(activePrefix);
    const partLogic = detectPartLogic(activePrefix, partNums);
    const count = extractCountConstraint(activePrefix, totalParts);

    const hasExplicitVerb =
      GAIN_RE.test(activePrefix) ||
      LOSE_RE.test(activePrefix) ||
      FORBID_RE.test(activePrefix) ||
      /\b(?:si\s+vous|vous\s+(?:avez|possédez)|requiert)\b/i.test(activePrefix);
    const isVerbLessContinuation =
      !hasExplicitVerb &&
      lastClauseSpecs.length > 0 &&
      /^\s*(?:,|et|ou|ni|ainsi\s+que)\b/i.test(rawPrefix);

    let mode: StatusMention['mode'] = 'require';
    if (GAIN_RE.test(activePrefix) && !FORBID_RE.test(activePrefix)) {
      mode = 'gain';
    } else if (LOSE_RE.test(activePrefix) && !FORBID_RE.test(activePrefix)) {
      mode = 'lose';
    } else if (FORBID_RE.test(activePrefix)) {
      mode = 'forbid';
    } else if (isVerbLessContinuation) {
      mode = lastClauseSpecs[lastClauseSpecs.length - 1].mode;
    }

    // For "gagnez toutes les parties restantes", populate all parts for the action button
    let effectiveParts = partNums;
    if (mode === 'gain' && count.allCount && partNums.length === 0) {
      effectiveParts = Array.from({ length: count.allCount }, (_, i) => i + 1);
    }

    const spec: PendingClauseSpec = {
      mode,
      partNums: effectiveParts,
      partLogic,
      count,
    };
    lastClauseSpecs = [spec];

    for (const t of targetNames) {
      const targetChecked = checkedStatuses[t.canonicalName] || [];
      const targetCount =
        !isAnaphora && t.totalParts !== totalParts && /\btoutes\s+les\s+parties\b/i.test(activePrefix)
          ? { ...count, allCount: t.totalParts }
          : count;
      pushMention(
        t.canonicalName,
        mode,
        effectiveParts,
        partLogic,
        targetChecked,
        targetCount
      );
    }

    // Keep unused variable check happy for single-target fast path
    void checked;
  }

  return mentions;
}

export function formatTargetLabel(
  target: NavTarget,
  journalData: JournalData = JOURNAL_DATA
): string {
  if (target.kind === 'secret') {
    return `Secret ${target.secretId}`;
  }
  const loc = journalData.locations[target.locationId];
  const locLabel = loc ? `${target.locationId} ${loc.name}` : `Lieu ${target.locationId}`;
  return target.sectionId ? `${locLabel} · Entrée ${target.sectionId}` : locLabel;
}
