import fs from 'fs';
import path from 'path';
import { execFileSync, spawnSync } from 'child_process';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { JOURNAL_DATA } from '../src/data/journalData.js';

// Load local secrets without ever committing them (.env* is gitignored)
dotenv.config({ path: '.env.local', quiet: true });
dotenv.config({ path: '.env', quiet: true });

const OUT_DIR = path.resolve('public/journal-assets/audio');
const MANIFEST_PATH = path.join(OUT_DIR, 'manifest.json');
const TMP_DIR = path.resolve('.tmp/narration');

const ABBREV_MAP = new Map([
  ['Rich', 'Richesse'],
  ['Nour', 'Nourriture'],
  ['Mag', 'Magie'],
  ['Rep', 'Réputation'],
  ['Rép', 'Réputation'],
  ['Exp', 'Expérience'],
]);

const STYLE_BY_TONE = {
  default:
    'Narrateur de dark fantasy épique et mélancolique en français (univers sombre de Tainted Grail). Voix grave, posée, théâtrale et solennelle. Respecte les pauses sur les points de suspension, accentue les mots en majuscules ou soulignés, et incarne subtilement les dialogues entre guillemets.',
  reve:
    'Narrateur de dark fantasy en français. Voix grave mais onirique, murmure solennel, éthéré et mystérieux, rythme lent et suspendu.',
  cauchemar:
    'Narrateur de dark fantasy en français. Voix sombre, rauque et oppressante, tension dramatique contenue, inflexions graves et menaçantes sur les mots accentués.',
  reve_et_cauchemar:
    'Narrateur de dark fantasy en français. Voix grave, troublée et inquiétante, oscillant entre mystère onirique et menace sourde.',
  menhir:
    'Narrateur de dark fantasy en français. Voix profonde, ancienne et solennelle, grave comme un rite ancestral gravé dans la pierre.',
};

function printHelp() {
  console.log(`
Générateur local par batch — Narration Dark Fantasy (Chroniques d'Avalon)

Usage:
  node scripts/generate_narration.mjs [options]

Options:
  --engine=gemini|edge       Moteur vocal (défaut: gemini)
  --model=<id>               Modèle Gemini TTS (défaut: gemini-3.8-flash-tts)
                             Alternative plus légère: gemini-3.8-flash-lite-tts
  --voice=<nom>              Voix (défaut Gemini: Charon | défaut Edge: fr-FR-HenriNeural)
  --mode=narrative|all       Texte lu (défaut: narrative = prose narrative en italique uniquement)
  --format=opus|mp3|wav      Format final stocké dans le repo (défaut: opus si ffmpeg présent, sinon wav)
  --master / --no-master     Mastering audio dark fantasy via ffmpeg (défaut: activé si ffmpeg présent)
  --only=<filtre>            Filtre ciblé: 101 | 101:intro | 101:sec:1 | secret:1 | secrets | boxes
  --limit=<N>                Nombre maximum de nouveaux fichiers à générer sur ce batch
  --delay=<ms>               Pause entre requêtes API (défaut: 1500 ms)
  --force                    Régénère même si le fichier audio existe déjà
  --sync-manifest            Reconstruit manifest.json à partir des fichiers présents puis quitte
  --dry-run                  Affiche le plan de génération et un aperçu des textes sans appeler d'API
  --help                     Affiche cette aide

Variables d'environnement (via .env.local ou shell, jamais commitées):
  GEMINI_API_KEY             Clé API Gemini requise pour --engine=gemini
`);
}

function parseArgs(argv) {
  const opts = {
    engine: 'gemini',
    model: 'gemini-3.8-flash-tts',
    voice: '',
    mode: 'narrative',
    format: '',
    master: true,
    only: '',
    limit: Infinity,
    delay: 1500,
    force: false,
    syncManifest: false,
    dryRun: false,
    help: false,
  };

  for (const arg of argv) {
    if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg === '--force') opts.force = true;
    else if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--sync-manifest') opts.syncManifest = true;
    else if (arg === '--master') opts.master = true;
    else if (arg === '--no-master') opts.master = false;
    else if (arg.startsWith('--engine=')) opts.engine = arg.split('=')[1];
    else if (arg.startsWith('--model=')) opts.model = arg.split('=')[1];
    else if (arg.startsWith('--voice=')) opts.voice = arg.split('=')[1];
    else if (arg.startsWith('--mode=')) opts.mode = arg.split('=')[1];
    else if (arg.startsWith('--format=')) opts.format = arg.split('=')[1];
    else if (arg.startsWith('--only=')) opts.only = arg.split('=')[1];
    else if (arg.startsWith('--limit=')) opts.limit = Number.parseInt(arg.split('=')[1], 10) || Infinity;
    else if (arg.startsWith('--delay=')) opts.delay = Math.max(0, Number.parseInt(arg.split('=')[1], 10) || 0);
  }

  if (!opts.voice) {
    opts.voice = opts.engine === 'edge' ? 'fr-FR-HenriNeural' : 'Charon';
  }
  return opts;
}

function hasCommand(cmd) {
  const res = spawnSync('which', [cmd], { stdio: 'ignore' });
  return res.status === 0;
}

function escapeXml(s) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function normalizeSpokenWord(text, expandAbbrevs) {
  let cleaned = text.replace(/\s+/g, ' ');
  if (expandAbbrevs) {
    for (const [abbr, full] of ABBREV_MAP.entries()) {
      cleaned = cleaned.replace(new RegExp(`\\b${abbr}\\b`, 'g'), full);
    }
  }
  return cleaned;
}

function runsToPlainSegments(runs, expandAbbrevs) {
  const segments = [];
  for (const r of runs || []) {
    if (r.t === 'icon') {
      segments.push({ text: ` ${r.label} `, emphasized: false });
    } else if (r.t === 'text') {
      const txt = normalizeSpokenWord(r.v, expandAbbrevs);
      if (!txt) continue;
      segments.push({ text: txt, emphasized: Boolean(r.bold) });
    }
  }
  return segments;
}

function isNarrativeParagraph(block) {
  if (block.type !== 'paragraph' || !block.runs?.length) return false;
  return block.runs.every((r) => r.t === 'icon' || r.italic);
}

function extractParagraphs(blocks, mode) {
  const paragraphs = [];
  const expandAbbrevs = mode === 'all';

  for (const b of blocks || []) {
    if (b.type === 'paragraph') {
      if (mode === 'narrative' && !isNarrativeParagraph(b)) continue;
      const segs = runsToPlainSegments(b.runs, expandAbbrevs);
      const raw = segs.map((s) => s.text).join('').replace(/\s+/g, ' ').trim();
      if (raw) paragraphs.push({ segs, raw });
    } else if (mode === 'all' && b.type === 'subheading') {
      if (b.text?.trim()) {
        paragraphs.push({ segs: [{ text: b.text.trim(), emphasized: true }], raw: b.text.trim() });
      }
    } else if (mode === 'all' && b.type === 'choices') {
      for (const it of b.items || []) {
        const segs = runsToPlainSegments(it.runs, true);
        const raw = segs.map((s) => s.text).join('').replace(/\s+/g, ' ').trim();
        if (raw) paragraphs.push({ segs, raw });
      }
    }
  }
  return paragraphs;
}

function buildGeminiText(paragraphs, model) {
  const supportsTags = model === 'gemini-3.8-flash-tts';
  const out = [];

  for (let i = 0; i < paragraphs.length; i++) {
    const p = paragraphs[i];
    if (supportsTags && i > 0 && (i % 2 === 0 || p.raw.startsWith('«'))) {
      out.push(`<breath> ${p.raw}`);
    } else {
      out.push(p.raw);
    }
  }
  return out.join('\n\n');
}

function buildEdgeSsml(paragraphs, voice, tone) {
  const prosodyByTone = {
    default: { rate: '-6%', pitch: '-3Hz' },
    reve: { rate: '-12%', pitch: '-2Hz' },
    cauchemar: { rate: '-10%', pitch: '-7Hz' },
    reve_et_cauchemar: { rate: '-11%', pitch: '-5Hz' },
    menhir: { rate: '-12%', pitch: '-6Hz' },
  };
  const prosody = prosodyByTone[tone] || prosodyByTone.default;

  const body = paragraphs
    .map((p) => {
      const inner = p.segs
        .map((seg) => {
          const escaped = escapeXml(seg.text);
          if (seg.emphasized || /\b[A-ZÀÂÉÈÊËÎÏÔÙÛÜÇ]{3,}\b/.test(seg.text)) {
            return `<emphasis level="strong">${escaped}</emphasis>`;
          }
          return escaped;
        })
        .join('')
        .replace(/…/g, '…<break time="320ms"/>');
      return `<p>${inner}</p>`;
    })
    .join('<break time="450ms"/>');

  return [
    `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="fr-FR">`,
    `<voice name="${escapeXml(voice)}">`,
    `<prosody rate="${prosody.rate}" pitch="${prosody.pitch}">`,
    body,
    `</prosody>`,
    `</voice>`,
    `</speak>`,
  ].join('');
}

function boxTypeToSlug(type) {
  if (type === 'RÊVE') return 'reve';
  if (type === 'CAUCHEMAR') return 'cauchemar';
  if (type === 'RÊVE_ET_CAUCHEMAR') return 'reve_et_cauchemar';
  return 'menhir';
}

function collectUnits(mode) {
  const units = [];

  const locIds = Object.keys(JOURNAL_DATA.locations).sort((a, b) => Number(a) - Number(b));
  for (const locId of locIds) {
    const loc = JOURNAL_DATA.locations[locId];

    if (loc.intro?.length) {
      const paragraphs = extractParagraphs(loc.intro, mode);
      if (paragraphs.length > 0) {
        units.push({
          id: `loc-${loc.id}-intro`,
          kind: 'intro',
          tone: 'default',
          locationId: loc.id,
          label: `Lieu ${loc.id} (${loc.name}) · Introduction`,
          paragraphs,
        });
      }
    }

    const secIds = Object.keys(loc.sections || {}).sort((a, b) => Number(a) - Number(b));
    for (const secId of secIds) {
      const sec = loc.sections[secId];
      const paragraphs = extractParagraphs(sec.blocks, mode);
      if (paragraphs.length > 0) {
        units.push({
          id: `loc-${loc.id}-sec-${secId}`,
          kind: 'section',
          tone: 'default',
          locationId: loc.id,
          sectionId: secId,
          label: `Lieu ${loc.id} (${loc.name}) · Entrée ${secId}`,
          paragraphs,
        });
      }
    }

    const typeCounters = new Map();
    for (const box of loc.specialBoxes || []) {
      const slug = boxTypeToSlug(box.type);
      const occ = typeCounters.get(slug) ?? 0;
      typeCounters.set(slug, occ + 1);
      const paragraphs = extractParagraphs(box.blocks, mode);
      if (paragraphs.length > 0) {
        units.push({
          id: `loc-${loc.id}-box-${slug}-${occ}`,
          kind: 'box',
          tone: slug,
          locationId: loc.id,
          label: `Lieu ${loc.id} (${loc.name}) · ${box.type} #${occ}`,
          paragraphs,
        });
      }
    }
  }

  const secretIds = Object.keys(JOURNAL_DATA.secrets).sort((a, b) => Number(a) - Number(b));
  for (const secretId of secretIds) {
    const secret = JOURNAL_DATA.secrets[secretId];
    const paragraphs = extractParagraphs(secret.blocks, mode);
    if (paragraphs.length > 0) {
      units.push({
        id: `secret-${secret.id}`,
        kind: 'secret',
        tone: 'default',
        secretId: secret.id,
        label: `Secret ${secret.id} (p.${secret.page})`,
        paragraphs,
      });
    }
  }

  return units;
}

function matchesOnlyFilter(unit, only) {
  if (!only) return true;
  if (only === 'secrets') return unit.kind === 'secret';
  if (only === 'boxes') return unit.kind === 'box';
  if (only.startsWith('secret:')) {
    const target = only.slice('secret:'.length);
    return unit.kind === 'secret' && unit.secretId === target;
  }
  if (only.includes(':sec:')) {
    const [locId, , secId] = only.split(':');
    return unit.locationId === locId && unit.sectionId === secId;
  }
  if (only.endsWith(':intro')) {
    const locId = only.split(':')[0];
    return unit.locationId === locId && unit.kind === 'intro';
  }
  return unit.locationId === only || unit.id === only;
}

function splitLongText(text, maxChars = 2200) {
  if (text.length <= maxChars) return [text];
  const paras = text.split('\n\n');
  const chunks = [];
  let buf = '';
  for (const p of paras) {
    if (buf && buf.length + p.length + 2 > maxChars) {
      chunks.push(buf);
      buf = p;
    } else {
      buf = buf ? `${buf}\n\n${p}` : p;
    }
  }
  if (buf) chunks.push(buf);
  return chunks;
}

function concatWavBuffers(wavBuffers) {
  if (wavBuffers.length === 1) return wavBuffers[0];
  const header = Buffer.from(wavBuffers[0].subarray(0, 44));
  const pcmParts = wavBuffers.map((b, i) => (i === 0 ? b.subarray(44) : b.subarray(44)));
  const totalPcmBytes = pcmParts.reduce((sum, p) => sum + p.length, 0);
  // Update RIFF chunk size (offset 4) and data subchunk size (offset 40)
  header.writeUInt32LE(36 + totalPcmBytes, 4);
  header.writeUInt32LE(totalPcmBytes, 40);
  return Buffer.concat([header, ...pcmParts]);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateGeminiWav(ttsAi, text, tone, opts) {
  const chunks = splitLongText(text, 2200);
  const wavBuffers = [];
  const style = STYLE_BY_TONE[tone] || STYLE_BY_TONE.default;

  for (const chunkText of chunks) {
    let attempt = 0;
    while (true) {
      try {
        const response = await ttsAi.models.generateContent({
          model: opts.model,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: chunkText,
                  speechMetadata: { style },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: opts.voice },
              },
            },
          },
        });

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!base64Audio) {
          throw new Error('Réponse Gemini sans données audio.');
        }
        wavBuffers.push(Buffer.from(base64Audio, 'base64'));
        break;
      } catch (err) {
        attempt++;
        const msg = err?.message || String(err);
        const isRateLimit = msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('503');
        if (isRateLimit && attempt <= 4) {
          const waitMs = Math.min(60000, 4000 * Math.pow(2, attempt - 1));
          console.warn(`  ⏳ Limite atteinte, nouvelle tentative dans ${Math.round(waitMs / 1000)}s...`);
          await sleep(waitMs);
          continue;
        }
        throw err;
      }
    }
  }

  return concatWavBuffers(wavBuffers);
}

function probeDurationSeconds(filePath, hasFfprobe) {
  if (!hasFfprobe) return undefined;
  try {
    const out = execFileSync(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
      { encoding: 'utf8' }
    ).trim();
    const num = Number.parseFloat(out);
    return Number.isFinite(num) ? Math.round(num * 10) / 10 : undefined;
  } catch {
    return undefined;
  }
}

function transcodeWithFfmpeg(inputPath, outPath, format, master) {
  const args = ['-y', '-i', inputPath];

  if (master) {
    // Warm dark-fantasy narrator voice chain + gentle loudness normalization
    args.push(
      '-af',
      'highpass=f=75,equalizer=f=190:t=q:w=1.2:g=2.5,equalizer=f=3200:t=q:w=1.4:g=-1.5,acompressor=threshold=-20dB:ratio=2.5:attack=15:release=180,loudnorm=I=-16:TP=-1.5:LRA=11'
    );
  }

  if (format === 'opus') {
    args.push('-c:a', 'libopus', '-b:a', '32k', '-vbr', 'on', '-application', 'voip');
  } else if (format === 'mp3') {
    args.push('-c:a', 'libmp3lame', '-b:a', '64k');
  } else {
    args.push('-c:a', 'pcm_s16le', '-ar', '24000', '-ac', '1');
  }

  args.push(outPath);
  execFileSync('ffmpeg', args, { stdio: 'ignore' });
}

function loadManifest() {
  if (!fs.existsSync(MANIFEST_PATH)) {
    return { version: 1, tracks: {} };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
    return { version: 1, tracks: parsed.tracks && typeof parsed.tracks === 'object' ? parsed.tracks : {} };
  } catch {
    return { version: 1, tracks: {} };
  }
}

function saveManifest(manifest) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const sortedTracks = {};
  for (const key of Object.keys(manifest.tracks).sort()) {
    sortedTracks[key] = manifest.tracks[key];
  }
  fs.writeFileSync(
    MANIFEST_PATH,
    JSON.stringify({ version: 1, tracks: sortedTracks }, null, 2) + '\n',
    'utf8'
  );
}

function syncManifestFromDisk(hasFfprobe) {
  const existing = loadManifest();
  const nextTracks = {};
  if (fs.existsSync(OUT_DIR)) {
    const files = fs.readdirSync(OUT_DIR).filter((f) => /\.(opus|mp3|wav)$/i.test(f));
    for (const file of files) {
      const id = file.replace(/\.(opus|mp3|wav)$/i, '');
      const prev = existing.tracks[id] || {};
      const fullPath = path.join(OUT_DIR, file);
      nextTracks[id] = {
        file,
        duration: prev.duration ?? probeDurationSeconds(fullPath, hasFfprobe),
        engine: prev.engine || 'local',
        voice: prev.voice || 'custom',
      };
    }
  }
  const manifest = { version: 1, tracks: nextTracks };
  saveManifest(manifest);
  console.log(`Manifest synchronisé : ${Object.keys(nextTracks).length} piste(s) indexée(s) dans ${path.relative(process.cwd(), MANIFEST_PATH)}`);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }

  const hasFfmpeg = hasCommand('ffmpeg');
  const hasFfprobe = hasCommand('ffprobe');
  const format = opts.format || (hasFfmpeg ? 'opus' : 'wav');

  if (opts.syncManifest) {
    syncManifestFromDisk(hasFfprobe);
    return;
  }

  const allUnits = collectUnits(opts.mode);
  const filteredUnits = allUnits.filter((u) => matchesOnlyFilter(u, opts.only));
  const manifest = loadManifest();

  const pendingUnits = filteredUnits.filter((u) => {
    if (opts.force) return true;
    const existing = manifest.tracks[u.id];
    if (existing?.file && fs.existsSync(path.join(OUT_DIR, existing.file))) {
      return false;
    }
    return !fs.existsSync(path.join(OUT_DIR, `${u.id}.${format}`));
  });

  const toProcess = pendingUnits.slice(0, opts.limit);
  const totalChars = toProcess.reduce(
    (sum, u) => sum + u.paragraphs.reduce((s, p) => s + p.raw.length, 0),
    0
  );

  console.log(`Entrées éligibles (${opts.mode}) : ${filteredUnits.length}`);
  console.log(`Déjà générées : ${filteredUnits.length - pendingUnits.length}`);
  console.log(`À générer dans ce batch : ${toProcess.length} (~${totalChars.toLocaleString('fr-FR')} caractères, format ${format})`);

  if (opts.dryRun) {
    console.log('\nAperçu des 3 premières pistes :');
    for (const u of toProcess.slice(0, 3)) {
      const preview =
        opts.engine === 'edge'
          ? u.paragraphs.map((p) => p.raw).join(' ').slice(0, 220)
          : buildGeminiText(u.paragraphs, opts.model).slice(0, 220);
      console.log(`- [${u.id}] ${u.label} (${u.tone})`);
      console.log(`  ${preview.replace(/\n/g, ' ')}…`);
    }
    return;
  }

  if (toProcess.length === 0) {
    console.log('Rien à générer.');
    return;
  }

  let ttsAi = null;
  if (opts.engine === 'gemini') {
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    if (!apiKey) {
      console.error(
        'Erreur : GEMINI_API_KEY est absente. Définissez-la dans .env.local (ignoré par git) ou dans votre shell avant de lancer le batch.'
      );
      process.exit(1);
    }
    ttsAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  } else if (opts.engine === 'edge') {
    if (!hasCommand('edge-tts')) {
      console.error('Erreur : la commande "edge-tts" est introuvable (installez-la avec: pip install edge-tts).');
      process.exit(1);
    }
  } else {
    console.error(`Moteur inconnu : ${opts.engine}`);
    process.exit(1);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.mkdirSync(TMP_DIR, { recursive: true });

  let generatedCount = 0;
  for (let i = 0; i < toProcess.length; i++) {
    const unit = toProcess[i];
    const outFile = `${unit.id}.${format}`;
    const outPath = path.join(OUT_DIR, outFile);
    const tmpRawPath = path.join(TMP_DIR, `${unit.id}.raw.${opts.engine === 'edge' ? 'mp3' : 'wav'}`);

    console.log(`[${i + 1}/${toProcess.length}] ${unit.id} — ${unit.label}`);

    try {
      if (opts.engine === 'gemini') {
        const spokenText = buildGeminiText(unit.paragraphs, opts.model);
        const wavBuffer = await generateGeminiWav(ttsAi, spokenText, unit.tone, opts);
        if (format === 'wav' && (!opts.master || !hasFfmpeg)) {
          fs.writeFileSync(outPath, wavBuffer);
        } else {
          fs.writeFileSync(tmpRawPath, wavBuffer);
          transcodeWithFfmpeg(tmpRawPath, outPath, format, opts.master && hasFfmpeg);
          fs.unlinkSync(tmpRawPath);
        }
      } else {
        const plainText = unit.paragraphs.map((p) => p.raw).join('\n\n');
        const txtPath = path.join(TMP_DIR, `${unit.id}.txt`);
        const prosodyByTone = {
          default: { rate: '-6%', pitch: '-3Hz' },
          reve: { rate: '-12%', pitch: '-2Hz' },
          cauchemar: { rate: '-10%', pitch: '-7Hz' },
          reve_et_cauchemar: { rate: '-11%', pitch: '-5Hz' },
          menhir: { rate: '-12%', pitch: '-6Hz' },
        };
        const prosody = prosodyByTone[unit.tone] || prosodyByTone.default;
        fs.writeFileSync(txtPath, plainText, 'utf8');
        execFileSync(
          'edge-tts',
          [
            '--voice',
            opts.voice,
            '--rate',
            prosody.rate,
            '--pitch',
            prosody.pitch,
            '--file',
            txtPath,
            '--write-media',
            tmpRawPath,
          ],
          { stdio: 'ignore' }
        );
        fs.unlinkSync(txtPath);
        if (format === 'mp3' && (!opts.master || !hasFfmpeg)) {
          fs.renameSync(tmpRawPath, outPath);
        } else {
          transcodeWithFfmpeg(tmpRawPath, outPath, format, opts.master && hasFfmpeg);
          fs.unlinkSync(tmpRawPath);
        }
      }

      const duration = probeDurationSeconds(outPath, hasFfprobe);
      manifest.tracks[unit.id] = {
        file: outFile,
        ...(duration !== undefined ? { duration } : {}),
        engine: opts.engine,
        voice: opts.voice,
      };
      saveManifest(manifest);
      generatedCount++;

      if (i + 1 < toProcess.length && opts.delay > 0) {
        await sleep(opts.delay);
      }
    } catch (err) {
      console.error(`  ✖ Échec pour ${unit.id}:`, err?.message || err);
      if (fs.existsSync(tmpRawPath)) fs.unlinkSync(tmpRawPath);
    }
  }

  console.log(`\nTerminé : ${generatedCount}/${toProcess.length} fichier(s) généré(s) dans ${path.relative(process.cwd(), OUT_DIR)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
