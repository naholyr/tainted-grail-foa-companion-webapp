import { JOURNAL_DATA } from '../data/journalData.js';
import type { NavTarget, StatusDefinition, TextRun } from '../types/journal';

export interface ParsedSegment {
  kind: 'runs' | 'link';
  runs: TextRun[];
  target?: NavTarget;
  label?: string;
}

export interface StatusMention {
  name: string;
  parts: number[]; // empty = any part ("au moins une partie" or 1-part status)
  mode: 'gain' | 'lose' | 'require' | 'forbid';
  satisfied: boolean | null; // null for gain/lose actions
}

const KNOWN_STATUS_MAP = new Map<string, StatusDefinition>();
for (const st of JOURNAL_DATA.statuses) {
  KNOWN_STATUS_MAP.set(normalizeStatusKey(st.name), st);
}

export function normalizeStatusKey(name: string): string {
  return name
    .replace(/\s+/g, ' ')
    .replace(/[’']/g, '’')
    .trim()
    .toLowerCase();
}

export function resolveEntryTarget(
  entryId: string,
  context: { kind: 'location'; locationId: string } | { kind: 'secret'; secretId: string },
  explicitBook?: 'secret' | string
): NavTarget {
  if (explicitBook === 'secret') {
    return { kind: 'secret', secretId: entryId };
  }
  if (explicitBook && JOURNAL_DATA.locations[explicitBook]) {
    return { kind: 'location', locationId: explicitBook, sectionId: entryId };
  }
  if (context.kind === 'location') {
    const loc = JOURNAL_DATA.locations[context.locationId];
    if (loc && loc.sections[entryId]) {
      return { kind: 'location', locationId: context.locationId, sectionId: entryId };
    }
  }
  if (JOURNAL_DATA.secrets[entryId]) {
    return { kind: 'secret', secretId: entryId };
  }
  if (context.kind === 'location') {
    return { kind: 'location', locationId: context.locationId, sectionId: entryId };
  }
  return { kind: 'secret', secretId: entryId };
}

export function normalizeLocationInitialTarget(locationId: string): NavTarget {
  const loc = JOURNAL_DATA.locations[locationId];
  if (loc && loc.intro.length === 0 && loc.sections['1']) {
    return { kind: 'location', locationId, sectionId: '1' };
  }
  return { kind: 'location', locationId, sectionId: null };
}

interface RawMatch {
  start: number;
  end: number;
  target: NavTarget;
  isEntryAction?: boolean;
}

export function parseRunsWithLinks(
  runs: TextRun[],
  context: { kind: 'location'; locationId: string } | { kind: 'secret'; secretId: string }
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

  // 1. Cross-location "entrée X du lieu Y" or "entrée X de Nom (Y)"
  const crossLocRe =
    /l[’']entrée\s+(\d+)\s+(?:du\s+lieu\s+(\d{3})|de\s+[^()]{2,45}\((\d{3})\))/gi;
  for (const m of fullText.matchAll(crossLocRe)) {
    const start = m.index ?? 0;
    const end = start + m[0].length;
    const entryId = m[1];
    const locId = m[2] || m[3];
    if (locId && JOURNAL_DATA.locations[locId] && !occupy(start, end)) {
      matches.push({ start, end, target: { kind: 'location', locationId: locId, sectionId: entryId }, isEntryAction: true });
    }
  }

  // 2. Explicit book of secrets: "l'entrée X du/de livre(s) des secrets"
  const secretBookRe = /l[’']entrée\s+(\d+)\s+(?:du|de)\s+livres?\s+des\s+secrets/gi;
  for (const m of fullText.matchAll(secretBookRe)) {
    const start = m.index ?? 0;
    const end = start + m[0].length;
    if (!occupy(start, end)) {
      matches.push({ start, end, target: { kind: 'secret', secretId: m[1] }, isEntryAction: true });
    }
  }

  // 3. Standard "l'entrée X"
  const entryRe = /l[’']entrée\s+(\d+)/gi;
  for (const m of fullText.matchAll(entryRe)) {
    const start = m.index ?? 0;
    const end = start + m[0].length;
    if (!occupy(start, end)) {
      matches.push({ start, end, target: resolveEntryTarget(m[1], context), isEntryAction: true });
    }
  }

  // 4. Location references: "lieu 121", "Lieu 109"
  const lieuRe = /\blieu\s+(\d{3})\b/gi;
  for (const m of fullText.matchAll(lieuRe)) {
    const start = m.index ?? 0;
    const end = start + m[0].length;
    const locId = m[1];
    if (JOURNAL_DATA.locations[locId] && !occupy(start, end)) {
      matches.push({ start, end, target: normalizeLocationInitialTarget(locId) });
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
    const linkRuns = sliceRuns(m.start, m.end);
    if (linkRuns.length > 0) {
      segments.push({ kind: 'link', runs: linkRuns, target: m.target });
    }
    cursor = m.end;
  }
  if (cursor < fullText.length) {
    const tail = sliceRuns(cursor, fullText.length);
    if (tail.length > 0) segments.push({ kind: 'runs', runs: tail });
  }

  const isEndOfExploration = /fin\s+de\s+l[’']exploration/i.test(fullText);
  const entryActionMatches = matches.filter((m) => m.isEntryAction);
  const candidateMatches = entryActionMatches.length > 0 ? entryActionMatches : matches;
  const targetKey = (t: NavTarget) =>
    t.kind === 'secret' ? `s:${t.secretId}` : `l:${t.locationId}:${t.sectionId ?? ''}`;
  const uniqueTargets = Array.from(
    new Map(candidateMatches.map((m) => [targetKey(m.target), m.target])).values()
  );
  const primaryTarget = uniqueTargets.length === 1 ? uniqueTargets[0] : null;

  return { segments, primaryTarget, isEndOfExploration };
}

export function extractStatusMentions(
  runs: TextRun[],
  checkedStatuses: Record<string, number[]>
): StatusMention[] {
  const fullText = runs.map((r) => (r.t === 'icon' ? ' ' : r.v)).join('');
  if (!/statut/i.test(fullText)) return [];

  const mentions: StatusMention[] = [];
  const seen = new Set<string>();
  const statusRe = /([^.;:!?\n]{0,90})statuts?\s*«\s*([^»]+?)\s*»/gi;

  for (const m of fullText.matchAll(statusRe)) {
    const prefix = m[1] || '';
    const rawName = m[2].replace(/\s+/g, ' ').trim();
    const def = KNOWN_STATUS_MAP.get(normalizeStatusKey(rawName));
    const canonicalName = def ? def.name : rawName;

    // Extract part numbers mentioned just before "statut « ... »"
    const partNums: number[] = [];
    const partRe = /(\d+)(?:re|e|ème)\b/gi;
    for (const pm of prefix.matchAll(partRe)) {
      const n = Number.parseInt(pm[1], 10);
      if (!Number.isNaN(n) && n >= 1 && n <= 12) partNums.push(n);
    }

    let mode: StatusMention['mode'] = 'require';
    if (/\b(?:gagnez|obtenez|cochez)\b/i.test(prefix)) {
      mode = 'gain';
    } else if (/\b(?:perdez|retirez|effacez)\b/i.test(prefix)) {
      mode = 'lose';
    } else if (/\b(?:n[’']avez\s+pas|ne\s+pas\s+avoir|sans\s+avoir)\b/i.test(prefix)) {
      mode = 'forbid';
    }

    const checked = checkedStatuses[canonicalName] || [];
    let satisfied: boolean | null = null;
    if (mode === 'require') {
      if (partNums.length > 0) {
        satisfied = partNums.every((p) => checked.includes(p));
      } else {
        satisfied = checked.length > 0;
      }
    } else if (mode === 'forbid') {
      if (partNums.length > 0) {
        satisfied = partNums.every((p) => !checked.includes(p));
      } else {
        satisfied = checked.length === 0;
      }
    }

    const dedupKey = `${mode}:${canonicalName}:${partNums.join(',')}`;
    if (!seen.has(dedupKey)) {
      seen.add(dedupKey);
      mentions.push({ name: canonicalName, parts: partNums, mode, satisfied });
    }
  }

  return mentions;
}

export function formatTargetLabel(target: NavTarget): string {
  if (target.kind === 'secret') {
    return `Secret ${target.secretId}`;
  }
  const loc = JOURNAL_DATA.locations[target.locationId];
  const locLabel = loc ? `${target.locationId} ${loc.name}` : `Lieu ${target.locationId}`;
  return target.sectionId ? `${locLabel} · Entrée ${target.sectionId}` : locLabel;
}
