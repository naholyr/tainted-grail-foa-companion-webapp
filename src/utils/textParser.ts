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

  // 1. Cross-location "entrée X du lieu Y", "entrée X du journal d'exploration du lieu Y",
  //    "entrée X de « Nom » dans le journal d'exploration (lieu Y)", or "entrée X du Journal du Nom (Y)"
  const crossLocRe =
    /l[’']entrée\s+(\d+)\s+(?:du\s+(?:journal(?:\s+d[’']exploration)?\s+du\s+)?lieu\s+(\d{3})|(?:du\s+journal(?:\s+d[’']exploration)?\s+(?:du|de|de\s+la|des|de\s+l[’'])\s+|de\s+)[^().\n]{2,65}\((?:lieu\s+)?(\d{3})\))/gi;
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

function extractPartNums(text: string): number[] {
  const nums: number[] = [];
  const partRe = /(\d+)(?:re|ere|e|ème)\b/gi;
  for (const pm of text.matchAll(partRe)) {
    const n = Number.parseInt(pm[1], 10);
    if (!Number.isNaN(n) && n >= 1 && n <= 12) nums.push(n);
  }
  return nums;
}

const FORBID_RE =
  /(?:\bn[’'](?:avez|a|ont)\s+(?:pas|aucun(?:e)?|ni)\b|\bne\s+(?:pas|devez\s+pas|doivent\s+pas)\s+avoir\b|\bsans\s+avoir\b|\bni\s+(?:la|le|l[’']|\d))/i;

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
  const statusRe = /([^.;:!?\n]{0,110})statuts?\s*«\s*([^»]+?)\s*»/gi;

  const pushMention = (
    canonicalName: string,
    mode: StatusMention['mode'],
    partNums: number[],
    checked: number[],
    minCount?: number,
    allCount?: number,
    detail?: string
  ) => {
    let satisfied: boolean | null = null;
    if (mode === 'require') {
      if (minCount !== undefined) {
        satisfied = checked.length >= minCount;
      } else if (allCount !== undefined) {
        satisfied = checked.length >= allCount;
      } else if (partNums.length > 0) {
        satisfied = partNums.every((p) => checked.includes(p));
      } else {
        satisfied = checked.length > 0;
      }
    } else if (mode === 'forbid') {
      if (allCount !== undefined) {
        satisfied = checked.length < allCount;
      } else if (partNums.length > 0) {
        satisfied = partNums.every((p) => !checked.includes(p));
      } else {
        satisfied = checked.length === 0;
      }
    }

    const dedupKey = `${mode}:${canonicalName}:${partNums.join(',')}:${minCount ?? ''}:${allCount ?? ''}`;
    if (!seen.has(dedupKey)) {
      seen.add(dedupKey);
      mentions.push({ name: canonicalName, parts: partNums, mode, satisfied, detail });
    }
  };

  for (const m of fullText.matchAll(statusRe)) {
    const prefix = m[1] || '';
    // Ignore descriptive multipliers like "pour chaque partie du statut « ... »"
    if (/pour\s+chaque\s+partie\s+du\s*$/i.test(prefix)) continue;

    const rawName = m[2].replace(/\s+/g, ' ').trim();
    const def = knownStatusMap.get(normalizeStatusKey(rawName));
    const canonicalName = def ? def.name : rawName;
    const checked = checkedStatuses[canonicalName] || [];

    // Handle combined condition on same status: "si vous avez la 1re partie, mais pas la 2e du"
    const splitMatch = prefix.match(/^(.*?),\s*mais\s+pas\s+(.+)$/i);
    if (splitMatch) {
      const reqParts = extractPartNums(splitMatch[1]);
      const forbParts = extractPartNums(splitMatch[2]);
      if (reqParts.length > 0 && forbParts.length > 0) {
        pushMention(canonicalName, 'require', reqParts, checked);
        pushMention(canonicalName, 'forbid', forbParts, checked);
        continue;
      }
    }

    const partNums = extractPartNums(prefix);
    const minMatch = prefix.match(/au\s+moins\s+(\d+)\s+parties?/i);
    const minCount = minMatch ? Number.parseInt(minMatch[1], 10) : undefined;
    const allMatch = prefix.match(/\bles\s+(\d+)\s+parties?\b/i);
    const allCount = allMatch ? Number.parseInt(allMatch[1], 10) : undefined;

    // If prefix is just a short conjunction like " ou du " after another "statut « ... »",
    // inspect the preceding clause in fullText for negation / gain / lose context.
    const matchIndex = m.index ?? 0;
    const isShortConnector = /^\s*(?:ou|et)\s+du\s*$/i.test(prefix);
    const contextPrefix = isShortConnector
      ? fullText.slice(Math.max(0, matchIndex - 120), matchIndex)
      : prefix;
    const effectiveParts =
      isShortConnector && partNums.length === 0 ? extractPartNums(contextPrefix) : partNums;

    let mode: StatusMention['mode'] = 'require';
    if (FORBID_RE.test(contextPrefix)) {
      mode = 'forbid';
    } else if (/\b(?:gagne[rz]?|obtenez|cochez)\b/i.test(contextPrefix)) {
      mode = 'gain';
    } else if (/\b(?:perdez|retirez|effacez)\b/i.test(contextPrefix)) {
      mode = 'lose';
    }

    const detail =
      minCount !== undefined
        ? `au moins ${minCount} partie${minCount > 1 ? 's' : ''}`
        : allCount !== undefined
          ? `toutes les ${allCount} parties`
          : undefined;

    pushMention(canonicalName, mode, effectiveParts, checked, minCount, allCount, detail);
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
