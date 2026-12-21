import fs from 'fs';
import path from 'path';
import { execFileSync, spawnSync } from 'child_process';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { JOURNAL_DATA } from '../src/data/journalData.js';
import { JOURNAL_DATA_LK } from '../src/data/journalDataLk.js';
import { JOURNAL_DATA_AOL } from '../src/data/journalDataAol.js';
import { JOURNAL_DATA_RD } from '../src/data/journalDataRd.js';

// Load local secrets without ever committing them (.env* is gitignored)
dotenv.config({ path: '.env.local', quiet: true });
dotenv.config({ path: '.env', quiet: true });

const CAMPAIGN_PROFILES = {
  avalon: {
    id: 'avalon',
    label: 'La Chute d’Avalon',
    data: JOURNAL_DATA,
    outDir: path.resolve('public/journal-assets/audio'),
  },
  lk: {
    id: 'lk',
    label: 'Le Dernier Chevalier',
    data: JOURNAL_DATA_LK,
    outDir: path.resolve('public/journal-assets/lk/audio'),
  },
  aol: {
    id: 'aol',
    label: 'L’Âge des Légendes',
    data: JOURNAL_DATA_AOL,
    outDir: path.resolve('public/journal-assets/aol/audio'),
  },
  rd: {
    id: 'rd',
    label: 'La Mort Rouge',
    data: JOURNAL_DATA_RD,
    outDir: path.resolve('public/journal-assets/rd/audio'),
  },
};

const TMP_DIR = path.resolve('.tmp/narration');
const EDGE_TTS_CMD = './venv/bin/edge-tts';

const SAMPLES_DIR = path.resolve('.tmp/voice-samples');

const DEFAULT_SAMPLE_TEXT =
  'Un profond sentiment de perte plane sur Cuanacht… Le menhir qui se dresse sur la place du marché est presque éteint. « Vous nous aviez promis que tout irait bien… », murmure une voix dans la brume.';

const GEMINI_VOICES = [
  { name: 'Algenib', gender: 'H', timbre: 'Rocailleuse, grave', darkFantasy: true },
  { name: 'Charon', gender: 'H', timbre: 'Posée, grave et solennelle', darkFantasy: true },
  { name: 'Algieba', gender: 'H', timbre: 'Veloutée, registre grave', darkFantasy: true },
  { name: 'Orus', gender: 'H', timbre: 'Ferme, calme et autoritaire', darkFantasy: true },
  { name: 'Fenrir', gender: 'H', timbre: 'Intense, dramatique', darkFantasy: true },
  { name: 'Gacrux', gender: 'F', timbre: 'Mûre, posée et grave (défaut menhirs)', darkFantasy: true },
  { name: 'Schedar', gender: 'H', timbre: 'Régulière, grave-médium', darkFantasy: false },
  { name: 'Umbriel', gender: 'H', timbre: 'Détendue, grave-médium', darkFantasy: false },
  { name: 'Enceladus', gender: 'H', timbre: 'Soufflée, intime', darkFantasy: false },
  { name: 'Iapetus', gender: 'H', timbre: 'Claire, articulée', darkFantasy: false },
  { name: 'Rasalgethi', gender: 'H', timbre: 'Informative, médium', darkFantasy: false },
  { name: 'Alnilam', gender: 'H', timbre: 'Assurée, ferme', darkFantasy: false },
  { name: 'Achird', gender: 'H', timbre: 'Chaleureuse, amicale', darkFantasy: false },
  { name: 'Puck', gender: 'H', timbre: 'Vive, enjouée', darkFantasy: false },
  { name: 'Zubenelgenubi', gender: 'H', timbre: 'Décontractée', darkFantasy: false },
  { name: 'Sadaltager', gender: 'H', timbre: 'Posée, érudite', darkFantasy: false },
  { name: 'Sadachbia', gender: 'H', timbre: 'Animée', darkFantasy: false },
  { name: 'Kore', gender: 'F', timbre: 'Ferme, nette (défaut descriptions)', darkFantasy: true },
  { name: 'Despina', gender: 'F', timbre: 'Fluide, douce', darkFantasy: false },
  { name: 'Erinome', gender: 'F', timbre: 'Claire, éthérée (défaut rêves/cauchemars)', darkFantasy: true },
  { name: 'Sulafat', gender: 'F', timbre: 'Chaleureuse', darkFantasy: false },
  { name: 'Aoede', gender: 'F', timbre: 'Légère, naturelle', darkFantasy: false },
  { name: 'Leda', gender: 'F', timbre: 'Juvénile', darkFantasy: false },
  { name: 'Zephyr', gender: 'F', timbre: 'Lumineuse', darkFantasy: false },
  { name: 'Callirrhoe', gender: 'F', timbre: 'Détendue', darkFantasy: false },
  { name: 'Autonoe', gender: 'F', timbre: 'Lumineuse', darkFantasy: false },
  { name: 'Laomedeia', gender: 'F', timbre: 'Vive', darkFantasy: false },
  { name: 'Achernar', gender: 'F', timbre: 'Douce', darkFantasy: false },
  { name: 'Pulcherrima', gender: 'F', timbre: 'Expressive', darkFantasy: false },
  { name: 'Vindemiatrix', gender: 'F', timbre: 'Douce, posée', darkFantasy: false },
];

const CHIRP3_FRENCH_VOICES = [
  { name: 'fr-FR-Chirp3-HD-Charon', gender: 'H', timbre: 'Posée, grave et solennelle', darkFantasy: true },
  { name: 'fr-FR-Chirp3-HD-Algenib', gender: 'H', timbre: 'Rocailleuse, grave', darkFantasy: true },
  { name: 'fr-FR-Chirp3-HD-Algieba', gender: 'H', timbre: 'Veloutée, registre grave', darkFantasy: true },
  { name: 'fr-FR-Chirp3-HD-Orus', gender: 'H', timbre: 'Ferme, calme et autoritaire', darkFantasy: true },
  { name: 'fr-FR-Chirp3-HD-Fenrir', gender: 'H', timbre: 'Intense, dramatique', darkFantasy: true },
  { name: 'fr-FR-Chirp3-HD-Gacrux', gender: 'F', timbre: 'Mûre, posée et grave', darkFantasy: true },
  { name: 'fr-FR-Chirp3-HD-Achird', gender: 'H', timbre: 'Chaleureuse, posée', darkFantasy: false },
  { name: 'fr-FR-Chirp3-HD-Alnilam', gender: 'H', timbre: 'Assurée, ferme', darkFantasy: false },
  { name: 'fr-FR-Chirp3-HD-Enceladus', gender: 'H', timbre: 'Soufflée, intime', darkFantasy: false },
  { name: 'fr-FR-Chirp3-HD-Iapetus', gender: 'H', timbre: 'Claire, articulée', darkFantasy: false },
  { name: 'fr-FR-Chirp3-HD-Achernar', gender: 'F', timbre: 'Douce', darkFantasy: false },
  { name: 'fr-FR-Chirp3-HD-Aoede', gender: 'F', timbre: 'Légère, naturelle', darkFantasy: false },
  { name: 'fr-FR-Chirp3-HD-Autonoe', gender: 'F', timbre: 'Lumineuse', darkFantasy: false },
  { name: 'fr-FR-Chirp3-HD-Callirrhoe', gender: 'F', timbre: 'Détendue', darkFantasy: false },
  { name: 'fr-FR-Chirp3-HD-Despina', gender: 'F', timbre: 'Fluide, douce', darkFantasy: false },
  { name: 'fr-FR-Chirp3-HD-Erinome', gender: 'F', timbre: 'Claire', darkFantasy: false },
  { name: 'fr-FR-Chirp3-HD-Kore', gender: 'F', timbre: 'Ferme, nette', darkFantasy: false },
  { name: 'fr-FR-Chirp3-HD-Laomedeia', gender: 'F', timbre: 'Vive', darkFantasy: false },
  { name: 'fr-FR-Chirp3-HD-Leda', gender: 'F', timbre: 'Juvénile', darkFantasy: false },
];

const OPENAI_VOICES = [
  { name: 'onyx', gender: 'H', timbre: 'Grave, profonde et autoritaire', darkFantasy: true },
  { name: 'ash', gender: 'H', timbre: 'Posée, claire et théâtrale', darkFantasy: true },
  { name: 'ballad', gender: 'H', timbre: 'Mélodique, conteur dramatique', darkFantasy: true },
  { name: 'cedar', gender: 'H', timbre: 'Chaleureuse, naturelle et posée', darkFantasy: true },
  { name: 'sage', gender: 'F', timbre: 'Calme, mûre et solennelle', darkFantasy: true },
  { name: 'verse', gender: 'H', timbre: 'Expressive, souple', darkFantasy: false },
  { name: 'fable', gender: 'N', timbre: 'Narrative, chaleureuse', darkFantasy: false },
  { name: 'echo', gender: 'H', timbre: 'Douce, modérée', darkFantasy: false },
  { name: 'alloy', gender: 'N', timbre: 'Équilibrée, neutre', darkFantasy: false },
  { name: 'coral', gender: 'F', timbre: 'Chaleureuse, vivante', darkFantasy: false },
  { name: 'marin', gender: 'F', timbre: 'Naturelle, articulée', darkFantasy: false },
  { name: 'nova', gender: 'F', timbre: 'Énergique, claire', darkFantasy: false },
  { name: 'shimmer', gender: 'F', timbre: 'Douce, lumineuse', darkFantasy: false },
];

const EDGE_FRENCH_VOICES = [
  { name: 'fr-FR-HenriNeural', gender: 'H', note: 'Français (France), grave et posée — recommandée sans clé API' },
  { name: 'fr-FR-RemyMultilingualNeural', gender: 'H', note: 'Français (France), multilingue, très naturelle' },
  { name: 'fr-FR-VivienneMultilingualNeural', gender: 'F', note: 'Français (France), multilingue, expressive' },
  { name: 'fr-FR-DeniseNeural', gender: 'F', note: 'Français (France), claire et articulée' },
  { name: 'fr-FR-EloiseNeural', gender: 'F', note: 'Français (France), douce' },
  { name: 'fr-CA-AntoineNeural', gender: 'H', note: 'Français (Canada), chaleureuse' },
  { name: 'fr-CA-JeanNeural', gender: 'H', note: 'Français (Canada), posée' },
  { name: 'fr-BE-GerardNeural', gender: 'H', note: 'Français (Belgique)' },
];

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
    'Narratrice de livre audio dark fantasy en français. Voix féminine mûre, posée, sobre et mélancolique, articulation très nette. Rythme fluide et naturel sans lenteur excessive, pauses mesurées sur la ponctuation, intonation retenue et non théâtrale.',
  reve:
    'Narratrice de livre audio dark fantasy en français. Voix féminine douce, posée et éthérée, atmosphère onirique et mystérieuse, articulation très nette. Rythme fluide et naturel sans lenteur excessive, pauses mesurées sur la ponctuation.',
  cauchemar:
    'Narratrice de livre audio dark fantasy en français. Voix féminine sombre, tendue et inquiétante mais contenue, articulation très nette. Rythme posé et naturel sans lenteur excessive, intonation retenue et non théâtrale.',
  reve_et_cauchemar:
    'Narratrice de livre audio dark fantasy en français. Voix féminine troublée, éthérée et inquiétante, oscillant entre douceur onirique et tension sourde, articulation très nette. Rythme fluide et naturel sans emphase excessive.',
  menhir:
    'Narratrice de livre audio dark fantasy en français. Voix féminine mûre, posée, sobre et recueillie, teintée de mystère ancien, articulation très nette. Rythme fluide et naturel sans lenteur excessive, intonation retenue et non théâtrale.',
  danse_macabre:
    'Narratrice de livre audio dark fantasy en français. Voix féminine sombre, obsédante et inquiétante mais contenue, cadence rythmée évoquant une procession macabre, articulation très nette. Intonation retenue et non théâtrale.',
};

const CHIRP3_RATE_BY_TONE = {
  default: 0.96,
  reve: 0.90,
  cauchemar: 0.93,
  reve_et_cauchemar: 0.91,
  menhir: 0.90,
  danse_macabre: 0.92,
};

const EDGE_PROSODY_BY_TONE = {
  default: { rate: '-6%', pitch: '-3Hz' },
  reve: { rate: '-12%', pitch: '-2Hz' },
  cauchemar: { rate: '-10%', pitch: '-7Hz' },
  reve_et_cauchemar: { rate: '-11%', pitch: '-5Hz' },
  menhir: { rate: '-12%', pitch: '-6Hz' },
  danse_macabre: { rate: '-10%', pitch: '-6Hz' },
};

function parseRateMultiplier(raw, fallback = 1.0) {
  if (!raw) return fallback;
  const val = String(raw).trim().toLowerCase();
  const named = {
    'x-slow': 0.78,
    slow: 0.88,
    medium: 1.0,
    normal: 1.0,
    fast: 1.12,
    'x-fast': 1.25,
  };
  if (val in named) return named[val];
  if (val.endsWith('%')) {
    const pct = Number.parseFloat(val.slice(0, -1));
    if (Number.isFinite(pct)) return Math.min(4.0, Math.max(0.25, Math.round((1 + pct / 100) * 100) / 100));
  }
  const num = Number.parseFloat(val);
  if (Number.isFinite(num) && num > 0) {
    return Math.min(4.0, Math.max(0.25, Math.round(num * 100) / 100));
  }
  return fallback;
}

function toEdgeRateString(rateOpt, tone) {
  if (!rateOpt) return (EDGE_PROSODY_BY_TONE[tone] || EDGE_PROSODY_BY_TONE.default).rate;
  const trimmed = String(rateOpt).trim();
  if (/^[+-]?\d+(?:\.\d+)?%$/.test(trimmed)) {
    return trimmed.startsWith('+') || trimmed.startsWith('-') ? trimmed : `+${trimmed}`;
  }
  const mult = parseRateMultiplier(trimmed, 1.0);
  const pct = Math.round((mult - 1) * 100);
  return `${pct >= 0 ? '+' : ''}${pct}%`;
}

function parsePauseArg(raw, fallbackMs) {
  if (raw === undefined || raw === null || raw === '') return fallbackMs;
  const val = String(raw).trim().toLowerCase();
  if (val === 'none' || val === 'off' || val === '0') return 0;
  if (val === 'short') return 250;
  if (val === 'normal' || val === 'medium') return 450;
  if (val === 'long') return 750;
  if (val.endsWith('ms')) {
    const n = Number.parseFloat(val.slice(0, -2));
    return Number.isFinite(n) ? Math.max(0, Math.round(n)) : fallbackMs;
  }
  if (val.endsWith('s')) {
    const n = Number.parseFloat(val.slice(0, -1));
    return Number.isFinite(n) ? Math.max(0, Math.round(n * 1000)) : fallbackMs;
  }
  const n = Number.parseFloat(val);
  return Number.isFinite(n) ? Math.max(0, Math.round(n)) : fallbackMs;
}

function msToChirpMarkupTag(ms) {
  if (!ms || ms <= 0) return '';
  if (ms < 350) return '[pause short]';
  if (ms < 650) return '[pause]';
  return '[pause long]';
}

function normalizeChirp3Voice(voiceName) {
  if (!voiceName) return 'fr-FR-Chirp3-HD-Charon';
  if (/^fr-[A-Z]{2}-/.test(voiceName) || voiceName.includes('-Chirp3-')) {
    return voiceName;
  }
  return `fr-FR-Chirp3-HD-${voiceName}`;
}

function extractChirp3LanguageCode(voiceName) {
  const m = voiceName.match(/^([a-z]{2}-[A-Z]{2})-/);
  return m ? m[1] : 'fr-FR';
}

function printHelp() {
  console.log(`
Générateur local par batch — Narration Dark Fantasy (Tainted Grail)

Usage:
  node scripts/generate_narration.mjs [--campaign=avalon|lk|aol|rd] [options]

Options de campagne:
  --campaign=avalon|lk|aol|rd Campagne cible (défaut: avalon)
                              - avalon : La Chute d'Avalon -> public/journal-assets/audio/
                              - lk     : Le Dernier Chevalier -> public/journal-assets/lk/audio/
                              - aol    : L'Âge des Légendes -> public/journal-assets/aol/audio/
                              - rd     : La Mort Rouge -> public/journal-assets/rd/audio/

Options moteur & voix:
  --engine=gemini|chirp3|gpt4|edge
                             Moteur vocal (défaut: gemini)
                             - gemini : Gemini TTS (style libre + balises <breath>)
                             - chirp3 : Google Cloud TTS Chirp 3: HD (1M car./mois gratuits)
                             - gpt4   : OpenAI TTS (gpt-4o-mini-tts avec instructions)
                             - edge   : Edge-TTS local sans clé API
  --model=<id>               Modèle (gemini: gemini-3.8-flash-tts / gemini-3.8-flash-lite-tts
                             | gpt4: gpt-4o-mini-tts / tts-1-hd)
  --voice=<nom>              Voix principale / descriptions (défaut gemini: Kore
                             | chirp3: fr-FR-Chirp3-HD-Charon | gpt4: onyx | edge: fr-FR-HenriNeural)
  --dream-voice=<nom|same>   Voix dédiée aux Rêves, Cauchemars et Rêve & Cauchemar
                             (défaut gemini: Erinome ; "same" = identique à --voice)
  --menhir-voice=<nom|same>  Voix dédiée aux encadrés Menhir (défaut gemini: Gacrux ;
                             "same" = identique à --voice)
  --tone-voice=<ton>:<nom>   Surcharge fine par ton (répétable). Tons: default, reve, cauchemar,
                             reve_et_cauchemar, menhir, danse_macabre
  --list-voices              Affiche les voix disponibles puis quitte
  --sample-voices            Génère de courts extraits comparatifs dans .tmp/voice-samples/
  --voices=<v1,v2|all>       Liste de voix pour --sample-voices (défaut: sélection dark fantasy)
  --sample-text=<texte>      Texte personnalisé pour --sample-voices

Options de prosodie & formatage du texte:
  --rate=<val>               Débit global : multiplicateur (0.92, 1.0, 1.1), pourcentage (-8%),
                             ou mot-clé (x-slow, slow, medium, fast). Surcharge le profil par ton.
  --pitch=<val>              Hauteur de voix pour edge-tts (ex: -4Hz, -2st). Défaut par ton.
  --pause=<val>              Pause entre paragraphes sur chirp3 : ms (450), short, normal, long, none
                             (défaut: 450 ms).
  --ellipsis-pause=<val>     Pause sur "…" sur chirp3 : ms (280), short, normal, long, none
                             (défaut: 280 ms).
  --chirp-input=markup|ssml|text
                             Format envoyé à Chirp 3: HD (défaut: markup)
                             - markup : balises natives [pause short] / [pause] / [pause long]
                             - ssml   : SSML <speak><p>...</p><break time="..."/></speak>
                             - text   : texte brut sans balises
  --style=<texte>            Remplace la consigne de style dark fantasy (gemini / gpt4)
  --style-append=<texte>     Ajoute une précision au style existant (gemini / gpt4)
  --no-breath                Désactive l'insertion auto de <breath> sur gemini-3.8-flash-tts

Options de batch & export:
  --mode=narrative|all       Texte lu (défaut: narrative = prose narrative en italique uniquement)
  --format=opus|mp3|wav      Format final stocké dans le repo (défaut: opus si ffmpeg présent, sinon wav)
  --master / --no-master     Mastering audio via ffmpeg (défaut: désactivé)
  --only=<filtre>            Filtre ciblé: 101 | 101:intro | 101:sec:1 | secret:1 | secrets | boxes
  --limit=<N>                Nombre maximum de nouveaux fichiers à générer sur ce batch
  --delay=<ms>               Pause entre requêtes API (défaut: 1500 ms)
  --force                    Régénère même si le fichier audio existe déjà
  --sync-manifest            Reconstruit manifest.json à partir des fichiers présents puis quitte
  --dry-run                  Affiche le plan de génération et un aperçu des payloads sans appeler d'API
  --help                     Affiche cette aide

Variables d'environnement (via .env.local ou shell, jamais commitées):
  GEMINI_API_KEY             Requise pour --engine=gemini
  GOOGLE_CLOUD_TTS_API_KEY   (ou GOOGLE_CLOUD_API_KEY / GOOGLE_CLOUD_ACCESS_TOKEN) pour --engine=chirp3
  OPENAI_API_KEY             Requise pour --engine=gpt4
`);
}

const VALID_TONES = new Set(['default', 'reve', 'cauchemar', 'reve_et_cauchemar', 'menhir', 'danse_macabre']);

function parseArgs(argv) {
  const opts = {
    campaign: 'avalon',
    engine: 'gemini',
    engineExplicit: false,
    model: '',
    modelExplicit: false,
    voice: '',
    dreamVoice: '',
    dreamVoiceExplicit: false,
    menhirVoice: '',
    menhirVoiceExplicit: false,
    toneVoices: {},
    rate: '',
    pitch: '',
    pauseMs: 450,
    ellipsisPauseMs: 280,
    chirpInput: 'markup',
    style: '',
    styleAppend: '',
    breath: true,
    listVoices: false,
    sampleVoices: false,
    voices: '',
    sampleText: '',
    mode: 'narrative',
    format: '',
    master: false,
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
    else if (arg === '--list-voices') opts.listVoices = true;
    else if (arg === '--sample-voices') opts.sampleVoices = true;
    else if (arg === '--master') opts.master = true;
    else if (arg === '--no-master') opts.master = false;
    else if (arg === '--breath') opts.breath = true;
    else if (arg === '--no-breath') opts.breath = false;
    else if (arg.startsWith('--campaign=')) {
      const val = arg.slice('--campaign='.length).trim().toLowerCase();
      if (!(val in CAMPAIGN_PROFILES)) {
        console.error(
          `Campagne inconnue : "${val}" (valeurs supportées : ${Object.keys(CAMPAIGN_PROFILES).join(', ')})`
        );
        process.exit(1);
      }
      opts.campaign = val;
    } else if (arg.startsWith('--engine=')) {
      opts.engine = arg.split('=')[1];
      opts.engineExplicit = true;
    } else if (arg.startsWith('--model=')) {
      opts.model = arg.split('=')[1];
      opts.modelExplicit = true;
    } else if (arg.startsWith('--voice=')) opts.voice = arg.slice('--voice='.length).trim();
    else if (arg.startsWith('--dream-voice=')) {
      opts.dreamVoice = arg.slice('--dream-voice='.length).trim();
      opts.dreamVoiceExplicit = true;
    } else if (arg.startsWith('--menhir-voice=')) {
      opts.menhirVoice = arg.slice('--menhir-voice='.length).trim();
      opts.menhirVoiceExplicit = true;
    } else if (arg.startsWith('--tone-voice=')) {
      const rawPair = arg.slice('--tone-voice='.length);
      const colonIdx = rawPair.indexOf(':');
      if (colonIdx === -1) {
        console.error(`Option --tone-voice invalide : "${rawPair}" (attendu : <ton>:<voix>)`);
        process.exit(1);
      }
      const toneName = rawPair.slice(0, colonIdx).trim();
      const voiceName = rawPair.slice(colonIdx + 1).trim();
      if (!VALID_TONES.has(toneName) || !voiceName) {
        console.error(
          `Option --tone-voice invalide : "${rawPair}" (tons valides : ${Array.from(VALID_TONES).join(', ')})`
        );
        process.exit(1);
      }
      opts.toneVoices[toneName] = voiceName;
    } else if (arg.startsWith('--rate=')) opts.rate = arg.slice('--rate='.length);
    else if (arg.startsWith('--pitch=')) opts.pitch = arg.slice('--pitch='.length);
    else if (arg.startsWith('--pause=')) opts.pauseMs = parsePauseArg(arg.slice('--pause='.length), 450);
    else if (arg.startsWith('--ellipsis-pause=')) opts.ellipsisPauseMs = parsePauseArg(arg.slice('--ellipsis-pause='.length), 280);
    else if (arg.startsWith('--chirp-input=')) {
      const val = arg.slice('--chirp-input='.length).trim().toLowerCase();
      if (val === 'markup' || val === 'ssml' || val === 'text') opts.chirpInput = val;
      else {
        console.error(`Option --chirp-input invalide : "${val}" (attendu : markup | ssml | text)`);
        process.exit(1);
      }
    } else if (arg.startsWith('--style=')) opts.style = arg.slice('--style='.length);
    else if (arg.startsWith('--style-append=')) opts.styleAppend = arg.slice('--style-append='.length);
    else if (arg.startsWith('--voices=')) opts.voices = arg.slice('--voices='.length);
    else if (arg.startsWith('--sample-text=')) opts.sampleText = arg.slice('--sample-text='.length);
    else if (arg.startsWith('--mode=')) opts.mode = arg.split('=')[1];
    else if (arg.startsWith('--format=')) opts.format = arg.split('=')[1];
    else if (arg.startsWith('--only=')) opts.only = arg.slice('--only='.length);
    else if (arg.startsWith('--limit=')) opts.limit = Number.parseInt(arg.split('=')[1], 10) || Infinity;
    else if (arg.startsWith('--delay=')) opts.delay = Math.max(0, Number.parseInt(arg.split('=')[1], 10) || 0);
  }

  if (!opts.modelExplicit) {
    if (opts.engine === 'gpt4') opts.model = 'gpt-4o-mini-tts';
    else if (opts.engine === 'gemini') opts.model = 'gemini-3.8-flash-tts';
  }

  if (!opts.voice) {
    if (opts.engine === 'edge') opts.voice = 'fr-FR-HenriNeural';
    else if (opts.engine === 'chirp3') opts.voice = 'fr-FR-Chirp3-HD-Charon';
    else if (opts.engine === 'gpt4') opts.voice = 'onyx';
    else opts.voice = 'Kore';
  } else if (opts.engine === 'chirp3') {
    opts.voice = normalizeChirp3Voice(opts.voice);
  }

  if (!opts.dreamVoiceExplicit && opts.engine === 'gemini') {
    opts.dreamVoice = 'Erinome';
  }
  if (!opts.menhirVoiceExplicit && opts.engine === 'gemini') {
    opts.menhirVoice = 'Gacrux';
  }

  if (opts.engine === 'chirp3') {
    if (opts.dreamVoice && opts.dreamVoice !== 'same') {
      opts.dreamVoice = normalizeChirp3Voice(opts.dreamVoice);
    }
    if (opts.menhirVoice && opts.menhirVoice !== 'same') {
      opts.menhirVoice = normalizeChirp3Voice(opts.menhirVoice);
    }
    for (const [t, v] of Object.entries(opts.toneVoices)) {
      if (v !== 'same') opts.toneVoices[t] = normalizeChirp3Voice(v);
    }
  }

  return opts;
}

function resolveVoiceForTone(tone, opts) {
  const override = opts.toneVoices?.[tone];
  if (override) {
    return override === 'same' ? opts.voice : override;
  }
  if (tone === 'reve' || tone === 'cauchemar' || tone === 'reve_et_cauchemar') {
    if (opts.dreamVoice && opts.dreamVoice !== 'same') {
      return opts.dreamVoice;
    }
    return opts.voice;
  }
  if (tone === 'menhir' && opts.menhirVoice && opts.menhirVoice !== 'same') {
    return opts.menhirVoice;
  }
  return opts.voice;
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

const NON_NARRATIVE_RULE_RE =
  /\b(?:Gagnez|Perdez|Allez|Défaussez|Piochez|Lancez|Résolvez|Choisissez|Retirez|Attachez|Placez|Mélangez|Fin de l’exploration|lisez ce qui suit|Si vous|Chaque (?:membre|personnage)|FÉLICITATIONS|IMPORTANT|Astuce|Nouvelle tâche|Requiert)\b|\d/;

function isProseItalicRun(run) {
  return run?.t === 'text' && Boolean(run.italic) && !run.bold;
}

function repairItalicRuns(runs) {
  const out = runs.map((r) => ({ ...r }));
  for (let i = 0; i < out.length; i++) {
    const r = out[i];
    if (r.t !== 'text' || r.italic || r.bold) continue;
    const trimmed = r.v.trim();
    if (!trimmed) continue;

    const prev = out[i - 1];
    const next = out[i + 1];
    const prevOk = !prev || isProseItalicRun(prev);
    const nextOk = !next || isProseItalicRun(next);
    const prevIsItalic = isProseItalicRun(prev);
    const nextIsItalic = isProseItalicRun(next);

    const isTinyPunctOrFrag =
      (/^[.,;:!?…«»"'()—–-]+$/.test(trimmed) || (trimmed.length <= 3 && !/\d/.test(trimmed))) &&
      prevOk &&
      nextOk &&
      (prevIsItalic || nextIsItalic);
    const isBrokenWordFrag =
      /^(?:avez|vous avez)$/i.test(trimmed) &&
      prevOk &&
      nextOk &&
      (prevIsItalic || nextIsItalic);
    const isSandwichedWord =
      prevIsItalic && nextIsItalic && trimmed.length <= 24 && !NON_NARRATIVE_RULE_RE.test(r.v);

    if (isTinyPunctOrFrag || isBrokenWordFrag || isSandwichedWord) {
      r.italic = true;
    }
  }
  return out;
}

function extractNarrativeRuns(block) {
  if (block.type !== 'paragraph' || !block.runs?.length) return null;
  const repaired = repairItalicRuns(block.runs);
  const hasNonProse = repaired.some(
    (r) => r.t === 'text' && r.v.trim().length > 0 && !isProseItalicRun(r)
  );
  if (!hasNonProse) return repaired;

  const italicSegs = [];
  let cur = [];
  for (const r of repaired) {
    if (isProseItalicRun(r)) {
      cur.push(r);
    } else if (r.t === 'icon' && cur.length > 0) {
      cur.push(r);
    } else if (cur.length > 0) {
      italicSegs.push(cur);
      cur = [];
    }
  }
  if (cur.length > 0) italicSegs.push(cur);

  const kept = [];
  for (const seg of italicSegs) {
    const txt = seg
      .filter((r) => r.t === 'text')
      .map((r) => r.v)
      .join('')
      .replace(/\s+/g, ' ')
      .trim();
    if (!txt || txt.length < 25) continue;
    if (/^(?:Le Dernier Chevalier|L’Âge des Légendes|La Chute d’Avalon|La Mort Rouge)\b/i.test(txt) && txt.length < 60) {
      continue;
    }
    if (kept.length > 0) kept.push({ t: 'text', v: ' ' });
    kept.push(...seg);
  }
  return kept.length > 0 ? kept : null;
}

function extractParagraphs(blocks, mode) {
  const paragraphs = [];
  const expandAbbrevs = mode === 'all';

  for (const b of blocks || []) {
    if (b.type === 'paragraph') {
      let runs = b.runs;
      let extractedMixed = false;
      if (mode === 'narrative') {
        const narrRuns = extractNarrativeRuns(b);
        if (!narrRuns) continue;
        extractedMixed = narrRuns.length < (b.runs?.length || 0);
        runs = narrRuns;
      }
      const segs = runsToPlainSegments(runs, expandAbbrevs);
      let raw = segs.map((s) => s.text).join('').replace(/\s+/g, ' ').trim();
      if (extractedMixed) {
        raw = raw.replace(/^[–—-]\s+/, '');
        if (/^[a-zàâäéèêëîïôöùûüçœ]/.test(raw)) {
          raw = raw[0].toUpperCase() + raw.slice(1);
        }
      }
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

function buildStyleInstruction(tone, opts) {
  let style = opts.style || STYLE_BY_TONE[tone] || STYLE_BY_TONE.default;
  if (opts.styleAppend) {
    style = `${style} ${opts.styleAppend}`;
  }
  if (opts.rate) {
    const mult = parseRateMultiplier(opts.rate, 1.0);
    if (mult < 0.95) {
      style = `${style} Adopte un débit lent et posé (environ ${mult}x la vitesse normale).`;
    } else if (mult > 1.05) {
      style = `${style} Adopte un débit légèrement plus soutenu (environ ${mult}x la vitesse normale).`;
    } else {
      style = `${style} Adopte un débit naturel et régulier (${mult}x).`;
    }
  }
  return style;
}

function buildGeminiText(paragraphs, opts) {
  const supportsTags = opts.model === 'gemini-3.8-flash-tts' && opts.breath !== false;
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

function buildChirp3Input(paragraphs, opts) {
  if (opts.chirpInput === 'text') {
    return { text: paragraphs.map((p) => p.raw).join('\n\n') };
  }

  if (opts.chirpInput === 'ssml') {
    const paraBreak = opts.pauseMs > 0 ? `<break time="${opts.pauseMs}ms"/>` : '';
    const ellipsisBreak = opts.ellipsisPauseMs > 0 ? `<break time="${opts.ellipsisPauseMs}ms"/>` : '';
    const body = paragraphs
      .map((p) => {
        let escaped = escapeXml(p.raw);
        if (ellipsisBreak) {
          escaped = escaped.replace(/…/g, `…${ellipsisBreak}`);
        }
        return `<p>${escaped}</p>`;
      })
      .join(paraBreak);
    return { ssml: `<speak>${body}</speak>` };
  }

  // Default: 'markup' (Chirp 3: HD native [pause short] / [pause] / [pause long])
  const paraTag = msToChirpMarkupTag(opts.pauseMs);
  const ellipsisTag = msToChirpMarkupTag(opts.ellipsisPauseMs);
  const rendered = paragraphs
    .map((p) => (ellipsisTag ? p.raw.replace(/…/g, `… ${ellipsisTag}`) : p.raw))
    .join(paraTag ? ` ${paraTag} ` : '\n\n');
  return { markup: rendered };
}

function resolveChirp3SpeakingRate(tone, opts) {
  if (opts.rate) return parseRateMultiplier(opts.rate, 1.0);
  return CHIRP3_RATE_BY_TONE[tone] ?? CHIRP3_RATE_BY_TONE.default;
}

function textToParagraphs(text) {
  return String(text || '')
    .split(/\n{2,}/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((raw) => ({ segs: [{ text: raw, emphasized: false }], raw }));
}

function boxTypeToSlug(type) {
  if (type === 'RÊVE') return 'reve';
  if (type === 'CAUCHEMAR') return 'cauchemar';
  if (type === 'RÊVE_ET_CAUCHEMAR') return 'reve_et_cauchemar';
  if (type === 'DANSE_MACABRE') return 'danse_macabre';
  return 'menhir';
}

function collectUnits(journalData, mode) {
  const units = [];

  const locIds = Object.keys(journalData.locations).sort((a, b) => Number(a) - Number(b));
  for (const locId of locIds) {
    const loc = journalData.locations[locId];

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

  const secretIds = Object.keys(journalData.secrets).sort((a, b) => Number(a) - Number(b));
  for (const secretId of secretIds) {
    const secret = journalData.secrets[secretId];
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

function splitParagraphSentences(raw, maxChars) {
  if (raw.length <= maxChars) return [raw];
  const sentences = raw.match(/[^.!?…]+[.!?…]+(?:\s|$)|[^.!?…]+$/g) || [raw];
  const parts = [];
  let buf = '';
  for (const s of sentences) {
    const trimmed = s.trim();
    if (!trimmed) continue;
    if (buf && buf.length + trimmed.length + 1 > maxChars) {
      parts.push(buf);
      buf = trimmed;
    } else {
      buf = buf ? `${buf} ${trimmed}` : trimmed;
    }
  }
  if (buf) parts.push(buf);
  return parts;
}

function chunkParagraphs(paragraphs, maxChars = 2000) {
  const expanded = [];
  for (const p of paragraphs) {
    if (p.raw.length <= maxChars) {
      expanded.push(p);
    } else {
      for (const piece of splitParagraphSentences(p.raw, maxChars)) {
        expanded.push({ segs: [{ text: piece, emphasized: false }], raw: piece });
      }
    }
  }

  const chunks = [];
  let current = [];
  let currentLen = 0;

  for (const p of expanded) {
    const added = p.raw.length + (current.length > 0 ? 2 : 0);
    if (current.length > 0 && currentLen + added > maxChars) {
      chunks.push(current);
      current = [p];
      currentLen = p.raw.length;
    } else {
      current.push(p);
      currentLen += added;
    }
  }
  if (current.length > 0) chunks.push(current);
  return chunks;
}

function extractWavFmtAndPcm(wavBuf) {
  if (
    wavBuf.length < 44 ||
    wavBuf.toString('ascii', 0, 4) !== 'RIFF' ||
    wavBuf.toString('ascii', 8, 12) !== 'WAVE'
  ) {
    return { fmtChunk: null, pcm: wavBuf.subarray(44) };
  }

  let offset = 12;
  let fmtChunk = null;
  let pcm = null;

  while (offset + 8 <= wavBuf.length) {
    const chunkId = wavBuf.toString('ascii', offset, offset + 4);
    const chunkSize = wavBuf.readUInt32LE(offset + 4);
    const dataStart = offset + 8;

    if (chunkId === 'fmt ') {
      const end = Math.min(wavBuf.length, dataStart + chunkSize);
      fmtChunk = wavBuf.subarray(dataStart, end);
    } else if (chunkId === 'data') {
      const validSize =
        chunkSize === 0xffffffff || dataStart + chunkSize > wavBuf.length
          ? wavBuf.length - dataStart
          : chunkSize;
      pcm = wavBuf.subarray(dataStart, dataStart + validSize);
      break;
    }

    // RIFF chunks are padded to even byte boundaries
    const step = chunkSize + (chunkSize % 2);
    offset = dataStart + step;
    if (chunkSize === 0xffffffff) break;
  }

  return {
    fmtChunk,
    pcm: pcm ?? wavBuf.subarray(44),
  };
}

function concatWavBuffers(wavBuffers) {
  if (wavBuffers.length === 1) return wavBuffers[0];
  const parsed = wavBuffers.map(extractWavFmtAndPcm);
  const fmtChunk = parsed[0].fmtChunk;

  if (!fmtChunk) {
    const header = Buffer.from(wavBuffers[0].subarray(0, 44));
    const pcmParts = parsed.map((p) => p.pcm);
    const totalPcmBytes = pcmParts.reduce((sum, p) => sum + p.length, 0);
    header.writeUInt32LE(36 + totalPcmBytes, 4);
    header.writeUInt32LE(totalPcmBytes, 40);
    return Buffer.concat([header, ...pcmParts]);
  }

  const pcmParts = parsed.map((p) => p.pcm);
  const totalPcmBytes = pcmParts.reduce((sum, p) => sum + p.length, 0);
  const headerSize = 12 + 8 + fmtChunk.length + 8;
  const header = Buffer.alloc(headerSize);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(headerSize - 8 + totalPcmBytes, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(fmtChunk.length, 16);
  fmtChunk.copy(header, 20);
  const dataHeaderOffset = 20 + fmtChunk.length;
  header.write('data', dataHeaderOffset, 'ascii');
  header.writeUInt32LE(totalPcmBytes, dataHeaderOffset + 4);

  return Buffer.concat([header, ...pcmParts]);
}

class DailyQuotaError extends Error {
  constructor(message) {
    super(message);
    this.name = 'DailyQuotaError';
  }
}

function nextPacificMidnight(now = new Date()) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour12: false,
  });
  const getDayKey = (d) => {
    const parts = Object.fromEntries(fmt.formatToParts(d).map((p) => [p.type, p.value]));
    return `${parts.year}-${parts.month}-${parts.day}`;
  };
  const startDay = getDayKey(now);
  let t = now.getTime();
  while (getDayKey(new Date(t)) === startDay) {
    t += 15 * 60 * 1000;
  }
  while (getDayKey(new Date(t - 60 * 1000)) !== startDay) {
    t -= 60 * 1000;
  }
  return new Date(t - (t % 60000));
}

function parseGeminiErrorInfo(err) {
  const rawMsg = err?.message || String(err);
  let payload = null;

  const jsonStart = rawMsg.indexOf('{');
  if (jsonStart !== -1) {
    try {
      payload = JSON.parse(rawMsg.slice(jsonStart));
    } catch {
      payload = null;
    }
  }

  const errObj = payload?.error || payload || {};
  const code = errObj.code ?? err?.status ?? null;
  const status = errObj.status || '';
  const apiMessage = typeof errObj.message === 'string' ? errObj.message : rawMsg;
  const details = Array.isArray(errObj.details) ? errObj.details : [];

  let retryAfterSec = null;
  const violations = [];

  for (const d of details) {
    const type = String(d?.['@type'] || '');
    if (type.endsWith('RetryInfo') && typeof d.retryDelay === 'string') {
      const m = d.retryDelay.match(/(\d+(?:\.\d+)?)/);
      if (m) retryAfterSec = Number.parseFloat(m[1]);
    } else if (type.endsWith('QuotaFailure') && Array.isArray(d.violations)) {
      for (const v of d.violations) {
        violations.push({
          quotaId: v?.quotaId || '',
          quotaMetric: v?.quotaMetric || '',
          quotaValue: v?.quotaValue || '',
          model: v?.quotaDimensions?.model || '',
        });
      }
    }
  }

  if (retryAfterSec === null) {
    const m = apiMessage.match(/(?:retry in|retryDelay["']?\s*:\s*["']?)(\d+(?:\.\d+)?)\s*s/i);
    if (m) retryAfterSec = Number.parseFloat(m[1]);
  }

  const isBillingDepleted =
    code === 402 ||
    /prepayment credits are depleted|insufficient.*credit|payment required/i.test(apiMessage);
  const isDailyQuota = violations.some((v) => /PerDay|Daily/i.test(v.quotaId || v.quotaMetric));
  const isRateLimit =
    !isBillingDepleted &&
    (code === 429 ||
      code === 503 ||
      status === 'RESOURCE_EXHAUSTED' ||
      status === 'UNAVAILABLE' ||
      rawMsg.includes('429') ||
      rawMsg.includes('RESOURCE_EXHAUSTED') ||
      rawMsg.includes('503'));

  return {
    code,
    status,
    apiMessage,
    retryAfterSec,
    violations,
    isBillingDepleted,
    isDailyQuota,
    isRateLimit,
  };
}

function formatViolationsSummary(violations) {
  if (!violations.length) return '';
  return violations
    .map((v) => {
      const name = v.quotaId || v.quotaMetric.split('/').pop() || 'quota';
      const limit = v.quotaValue ? `limite : ${v.quotaValue}` : '';
      return [name, limit].filter(Boolean).join(', ');
    })
    .join(' | ');
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateGeminiWav(ttsAi, paragraphs, tone, opts) {
  const chunks = chunkParagraphs(paragraphs, 2000);
  const wavBuffers = [];
  const style = buildStyleInstruction(tone, opts);

  for (const chunkParas of chunks) {
    const chunkText = buildGeminiText(chunkParas, opts);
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
        const info = parseGeminiErrorInfo(err);
        const quotaDesc = formatViolationsSummary(info.violations);

        if (info.isBillingDepleted) {
          throw new DailyQuotaError(
            `Crédits prépayés Gemini épuisés ou manquants (HTTP ${info.code || 402}) : ${info.apiMessage}`
          );
        }

        if (info.isDailyQuota) {
          const resetDate = nextPacificMidnight();
          const localReset = resetDate.toLocaleString('fr-FR', {
            dateStyle: 'short',
            timeStyle: 'short',
          });
          const retryHint =
            info.retryAfterSec !== null
              ? ` (ou délai API indiqué : ${Math.ceil(info.retryAfterSec)}s)`
              : '';
          throw new DailyQuotaError(
            `Quota journalier Gemini atteint (${quotaDesc || info.status || '429'}). Renouvellement à minuit heure du Pacifique, soit le ${localReset} (heure locale)${retryHint}.`
          );
        }

        if (info.isRateLimit && attempt <= 4) {
          const waitMs =
            info.retryAfterSec !== null
              ? Math.min(180000, Math.ceil(info.retryAfterSec * 1000) + 1000)
              : Math.min(60000, 4000 * Math.pow(2, attempt - 1));
          const retryAt = new Date(Date.now() + waitMs).toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          });
          const reasonParts = [
            info.code ? `HTTP ${info.code}` : '',
            info.status,
            quotaDesc,
          ].filter(Boolean);
          const delaySource = info.retryAfterSec !== null ? 'délai API' : 'backoff';
          console.warn(
            `  ⏳ Limite atteinte (${reasonParts.join(' · ') || 'rate limit'}) — attente ${Math.round(waitMs / 1000)}s (${delaySource}), nouvelle tentative à ${retryAt}...`
          );
          if (info.apiMessage && attempt === 1) {
            const firstLine = info.apiMessage.split('\n')[0].trim();
            if (firstLine) console.warn(`     Détail API : ${firstLine}`);
          }
          await sleep(waitMs);
          continue;
        }

        if (info.apiMessage && info.apiMessage !== err?.message) {
          throw new Error(
            `${[info.code, info.status, quotaDesc].filter(Boolean).join(' · ')} — ${info.apiMessage}`
          );
        }
        throw err;
      }
    }
  }

  return concatWavBuffers(wavBuffers);
}

function resolveGoogleCloudAuth() {
  const apiKey = process.env.GOOGLE_CLOUD_TTS_API_KEY || process.env.GOOGLE_CLOUD_API_KEY || '';
  if (apiKey) return { type: 'apiKey', value: apiKey.trim() };

  const accessToken = process.env.GOOGLE_CLOUD_ACCESS_TOKEN || '';
  if (accessToken) return { type: 'bearer', value: accessToken.trim() };

  if (hasCommand('gcloud')) {
    try {
      const token = execFileSync('gcloud', ['auth', 'print-access-token'], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim();
      if (token) return { type: 'bearer', value: token };
    } catch {
      // Ignore if gcloud is not logged in
    }
  }
  return null;
}

function parseRetryAfterHeader(headers) {
  const msHeader = headers.get('retry-after-ms');
  if (msHeader) {
    const ms = Number.parseFloat(msHeader);
    if (Number.isFinite(ms) && ms >= 0) return ms / 1000;
  }
  const secHeader = headers.get('retry-after');
  if (secHeader) {
    const sec = Number.parseFloat(secHeader);
    if (Number.isFinite(sec) && sec >= 0) return sec;
  }
  return null;
}

async function generateChirp3Wav(auth, paragraphs, tone, opts) {
  const chunks = chunkParagraphs(paragraphs, 1800);
  const wavBuffers = [];
  const languageCode = extractChirp3LanguageCode(opts.voice);
  const speakingRate = resolveChirp3SpeakingRate(tone, opts);
  const url =
    auth.type === 'apiKey'
      ? `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(auth.value)}`
      : 'https://texttospeech.googleapis.com/v1/text:synthesize';

  const headers = { 'Content-Type': 'application/json' };
  if (auth.type === 'bearer') {
    headers.Authorization = `Bearer ${auth.value}`;
  }
  if (process.env.GOOGLE_CLOUD_PROJECT) {
    headers['X-Goog-User-Project'] = process.env.GOOGLE_CLOUD_PROJECT;
  }

  for (const chunkParas of chunks) {
    const inputPayload = buildChirp3Input(chunkParas, opts);
    let attempt = 0;
    while (true) {
      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          input: inputPayload,
          voice: {
            languageCode,
            name: opts.voice,
          },
          audioConfig: {
            audioEncoding: 'LINEAR16',
            speakingRate,
          },
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (!data?.audioContent) {
          throw new Error('Réponse Google Cloud TTS sans données audio.');
        }
        wavBuffers.push(Buffer.from(data.audioContent, 'base64'));
        break;
      }

      const rawText = await res.text();
      attempt++;
      const info = parseGeminiErrorInfo(new Error(rawText));
      const headerRetry = parseRetryAfterHeader(res.headers);
      const retrySec = info.retryAfterSec ?? headerRetry;
      const quotaDesc = formatViolationsSummary(info.violations);

      if (info.isDailyQuota) {
        const resetDate = nextPacificMidnight();
        const localReset = resetDate.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
        throw new DailyQuotaError(
          `Quota journalier Google Cloud TTS atteint (${quotaDesc || info.status || res.status}). Renouvellement estimé le ${localReset}.`
        );
      }

      if ((res.status === 429 || res.status === 503) && attempt <= 4) {
        const waitMs =
          retrySec !== null
            ? Math.min(180000, Math.ceil(retrySec * 1000) + 1000)
            : Math.min(60000, 4000 * Math.pow(2, attempt - 1));
        const retryAt = new Date(Date.now() + waitMs).toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
        const delaySource = retrySec !== null ? 'délai API' : 'backoff';
        console.warn(
          `  ⏳ Limite Chirp 3: HD atteinte (HTTP ${res.status}${quotaDesc ? ` · ${quotaDesc}` : ''}) — attente ${Math.round(waitMs / 1000)}s (${delaySource}), nouvelle tentative à ${retryAt}...`
        );
        await sleep(waitMs);
        continue;
      }

      throw new Error(`HTTP ${res.status} — ${info.apiMessage || rawText}`);
    }
  }

  return concatWavBuffers(wavBuffers);
}

async function generateOpenAiWav(apiKey, paragraphs, tone, opts) {
  const chunks = chunkParagraphs(paragraphs, 2000);
  const wavBuffers = [];
  const style = buildStyleInstruction(tone, opts);
  const supportsInstructions = opts.model.startsWith('gpt-4o');

  for (const chunkParas of chunks) {
    const chunkText = chunkParas.map((p) => p.raw).join('\n\n');
    let attempt = 0;
    while (true) {
      const payload = {
        model: opts.model,
        voice: opts.voice,
        input: chunkText,
        response_format: 'wav',
      };
      if (supportsInstructions) {
        payload.instructions = style;
      } else if (opts.rate) {
        payload.speed = parseRateMultiplier(opts.rate, 1.0);
      }

      const res = await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const arrBuf = await res.arrayBuffer();
        wavBuffers.push(Buffer.from(arrBuf));
        break;
      }

      const rawText = await res.text();
      attempt++;
      let errJson = null;
      try {
        errJson = JSON.parse(rawText);
      } catch {
        errJson = null;
      }

      const errObj = errJson?.error || {};
      const errCode = errObj.code || '';
      const errType = errObj.type || '';
      const errMessage = errObj.message || rawText;

      if (errCode === 'insufficient_quota' || errType === 'insufficient_quota') {
        throw new DailyQuotaError(
          `Quota ou crédit OpenAI épuisé (${errCode || errType}) : ${errMessage}`
        );
      }

      const retrySec = parseRetryAfterHeader(res.headers);
      if ((res.status === 429 || res.status >= 500) && attempt <= 4) {
        const waitMs =
          retrySec !== null
            ? Math.min(180000, Math.ceil(retrySec * 1000) + 1000)
            : Math.min(60000, 4000 * Math.pow(2, attempt - 1));
        const retryAt = new Date(Date.now() + waitMs).toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
        const delaySource = retrySec !== null ? 'délai API' : 'backoff';
        console.warn(
          `  ⏳ Limite OpenAI atteinte (HTTP ${res.status}${errCode ? ` · ${errCode}` : ''}) — attente ${Math.round(waitMs / 1000)}s (${delaySource}), nouvelle tentative à ${retryAt}...`
        );
        await sleep(waitMs);
        continue;
      }

      throw new Error(`HTTP ${res.status}${errCode ? ` · ${errCode}` : ''} — ${errMessage}`);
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

function getManifestPath(outDir) {
  return path.join(outDir, 'manifest.json');
}

function loadManifest(outDir) {
  const manifestPath = getManifestPath(outDir);
  if (!fs.existsSync(manifestPath)) {
    return { version: 1, tracks: {} };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    return { version: 1, tracks: parsed.tracks && typeof parsed.tracks === 'object' ? parsed.tracks : {} };
  } catch {
    return { version: 1, tracks: {} };
  }
}

function saveManifest(outDir, manifest) {
  fs.mkdirSync(outDir, { recursive: true });
  const sortedTracks = {};
  for (const key of Object.keys(manifest.tracks).sort()) {
    sortedTracks[key] = manifest.tracks[key];
  }
  fs.writeFileSync(
    getManifestPath(outDir),
    JSON.stringify({ version: 1, tracks: sortedTracks }, null, 2) + '\n',
    'utf8'
  );
}

function syncManifestFromDisk(outDir, hasFfprobe) {
  const existing = loadManifest(outDir);
  const nextTracks = {};
  if (fs.existsSync(outDir)) {
    const files = fs.readdirSync(outDir).filter((f) => /\.(opus|mp3|wav)$/i.test(f));
    for (const file of files) {
      const id = file.replace(/\.(opus|mp3|wav)$/i, '');
      const prev = existing.tracks[id] || {};
      const fullPath = path.join(outDir, file);
      nextTracks[id] = {
        file,
        duration: prev.duration ?? probeDurationSeconds(fullPath, hasFfprobe),
        engine: prev.engine || 'local',
        voice: prev.voice || 'custom',
      };
    }
  }
  const manifest = { version: 1, tracks: nextTracks };
  saveManifest(outDir, manifest);
  console.log(
    `Manifest synchronisé : ${Object.keys(nextTracks).length} piste(s) indexée(s) dans ${path.relative(process.cwd(), getManifestPath(outDir))}`
  );
}

async function printAvailableVoices(opts) {
  const showGemini = !opts.engineExplicit || opts.engine === 'gemini';
  const showChirp3 = !opts.engineExplicit || opts.engine === 'chirp3';
  const showGpt4 = !opts.engineExplicit || opts.engine === 'gpt4';
  const showEdge = !opts.engineExplicit || opts.engine === 'edge';

  if (showGemini) {
    console.log('\n=== Voix Gemini TTS (avec GEMINI_API_KEY, guidées par style dark fantasy) ===');
    for (const v of GEMINI_VOICES) {
      const star = v.darkFantasy ? '★' : ' ';
      console.log(`  ${star} ${v.name.padEnd(15)} [${v.gender}] ${v.timbre}`);
    }
    console.log('\n  ★ = recommandées pour une ambiance dark fantasy');
    console.log('  Tester des extraits : npm run generate:narration -- --sample-voices');
    console.log('  Ou cibler des voix  : npm run generate:narration -- --sample-voices --voices=Algenib,Charon,Algieba');
  }

  if (showChirp3) {
    console.log('\n=== Voix Google Cloud Chirp 3: HD en français (1M car./mois gratuits) ===');
    let printedLive = false;
    const gcpAuth = resolveGoogleCloudAuth();
    if (gcpAuth) {
      try {
        const url =
          gcpAuth.type === 'apiKey'
            ? `https://texttospeech.googleapis.com/v1/voices?languageCode=fr-FR&key=${encodeURIComponent(gcpAuth.value)}`
            : 'https://texttospeech.googleapis.com/v1/voices?languageCode=fr-FR';
        const headers = gcpAuth.type === 'bearer' ? { Authorization: `Bearer ${gcpAuth.value}` } : {};
        const res = await fetch(url, { headers });
        if (res.ok) {
          const data = await res.json();
          const liveChirp = (data.voices || [])
            .filter((v) => v.name?.includes('Chirp3-HD'))
            .sort((a, b) => a.name.localeCompare(b.name));
          if (liveChirp.length > 0) {
            const knownMap = new Map(CHIRP3_FRENCH_VOICES.map((v) => [v.name, v]));
            for (const v of liveChirp) {
              const meta = knownMap.get(v.name);
              const star = meta?.darkFantasy ? '★' : ' ';
              const gender = v.ssmlGender === 'MALE' ? 'H' : v.ssmlGender === 'FEMALE' ? 'F' : '?';
              console.log(`  ${star} ${v.name.padEnd(28)} [${gender}] ${meta?.timbre || 'Chirp 3: HD'}`);
            }
            printedLive = true;
          }
        }
      } catch {
        // Fallback to static list below
      }
    }
    if (!printedLive) {
      for (const v of CHIRP3_FRENCH_VOICES) {
        const star = v.darkFantasy ? '★' : ' ';
        console.log(`  ${star} ${v.name.padEnd(28)} [${v.gender}] ${v.timbre}`);
      }
    }
    console.log('\n  Astuce : --voice=Charon suffit avec --engine=chirp3 (préfixé automatiquement en fr-FR-Chirp3-HD-Charon).');
    console.log('  Tester des extraits : npm run generate:narration -- --engine=chirp3 --sample-voices');
  }

  if (showGpt4) {
    console.log('\n=== Voix OpenAI gpt-4o-mini-tts (avec OPENAI_API_KEY + instructions dark fantasy) ===');
    for (const v of OPENAI_VOICES) {
      const star = v.darkFantasy ? '★' : ' ';
      console.log(`  ${star} ${v.name.padEnd(15)} [${v.gender}] ${v.timbre}`);
    }
    console.log('\n  ★ = recommandées pour une ambiance dark fantasy');
    console.log('  Tester des extraits : npm run generate:narration -- --engine=gpt4 --sample-voices');
  }

  if (showEdge) {
    console.log('\n=== Voix Edge-TTS en français (sans clé API, via `pip install edge-tts`) ===');
    if (hasCommand(EDGE_TTS_CMD)) {
      try {
        const raw = execFileSync(EDGE_TTS_CMD, ['--list-voices'], { encoding: 'utf8' });
        const frLines = raw
          .split(/\r?\n/)
          .filter((l) => /\bfr-/i.test(l));
        if (frLines.length > 0) {
          for (const line of frLines) console.log(`  ${line}`);
        } else {
          for (const v of EDGE_FRENCH_VOICES) {
            console.log(`  ${v.name.padEnd(32)} [${v.gender}] ${v.note}`);
          }
        }
      } catch {
        for (const v of EDGE_FRENCH_VOICES) {
          console.log(`  ${v.name.padEnd(32)} [${v.gender}] ${v.note}`);
        }
      }
    } else {
      for (const v of EDGE_FRENCH_VOICES) {
        console.log(`  ${v.name.padEnd(32)} [${v.gender}] ${v.note}`);
      }
      console.log('\n  (Installez edge-tts avec `pip install edge-tts` pour lister et tester toutes les langues en direct)');
    }
    console.log('  Tester des extraits sans clé API : npm run generate:narration -- --engine=edge --sample-voices');
  }
  console.log('');
}

async function runVoiceSamples(opts, format, hasFfmpeg, hasFfprobe) {
  const sampleText = (opts.sampleText || DEFAULT_SAMPLE_TEXT).trim();
  let voiceList;
  if (opts.voices === 'all') {
    if (opts.engine === 'edge') voiceList = EDGE_FRENCH_VOICES.map((v) => v.name);
    else if (opts.engine === 'chirp3') voiceList = CHIRP3_FRENCH_VOICES.map((v) => v.name);
    else if (opts.engine === 'gpt4') voiceList = OPENAI_VOICES.map((v) => v.name);
    else voiceList = GEMINI_VOICES.map((v) => v.name);
  } else if (opts.voices) {
    voiceList = opts.voices
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((v) => (opts.engine === 'chirp3' ? normalizeChirp3Voice(v) : v));
  } else {
    if (opts.engine === 'edge') voiceList = EDGE_FRENCH_VOICES.slice(0, 6).map((v) => v.name);
    else if (opts.engine === 'chirp3') voiceList = CHIRP3_FRENCH_VOICES.filter((v) => v.darkFantasy).map((v) => v.name);
    else if (opts.engine === 'gpt4') voiceList = OPENAI_VOICES.filter((v) => v.darkFantasy).map((v) => v.name);
    else voiceList = GEMINI_VOICES.filter((v) => v.darkFantasy).map((v) => v.name);
  }

  const outSampleDir = path.join(SAMPLES_DIR, opts.engine);
  console.log(`Échantillons (${opts.engine}, format ${format}) : ${voiceList.length} voix`);
  console.log(`Texte : "${sampleText}"`);
  console.log(`Dossier : ${path.relative(process.cwd(), outSampleDir)}/`);

  if (opts.dryRun) {
    for (const v of voiceList) {
      console.log(`  - ${v}.${format}`);
    }
    return;
  }

  let ttsAi = null;
  let chirp3Auth = null;
  let openAiKey = '';

  if (opts.engine === 'gemini') {
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    if (!apiKey) {
      console.error(
        'Erreur : GEMINI_API_KEY est absente. Renseignez GEMINI_API_KEY dans .env.local ou choisissez un autre --engine.'
      );
      process.exit(1);
    }
    ttsAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  } else if (opts.engine === 'chirp3') {
    chirp3Auth = resolveGoogleCloudAuth();
    if (!chirp3Auth) {
      console.error(
        'Erreur : authentification Google Cloud TTS absente. Définissez GOOGLE_CLOUD_TTS_API_KEY (ou GOOGLE_CLOUD_API_KEY / GOOGLE_CLOUD_ACCESS_TOKEN) dans .env.local.'
      );
      process.exit(1);
    }
  } else if (opts.engine === 'gpt4') {
    openAiKey = process.env.OPENAI_API_KEY || '';
    if (!openAiKey) {
      console.error('Erreur : OPENAI_API_KEY est absente. Renseignez-la dans .env.local.');
      process.exit(1);
    }
  } else if (opts.engine === 'edge') {
    if (!hasCommand(EDGE_TTS_CMD)) {
      console.error('Erreur : la commande "edge-tts" est introuvable (installez-la avec: pip install edge-tts).');
      process.exit(1);
    }
  } else {
    console.error(`Moteur inconnu : ${opts.engine}`);
    process.exit(1);
  }

  fs.mkdirSync(outSampleDir, { recursive: true });
  fs.mkdirSync(TMP_DIR, { recursive: true });

  const sampleParagraphs = textToParagraphs(sampleText);

  for (let i = 0; i < voiceList.length; i++) {
    const voiceName = voiceList[i];
    const safeName = voiceName.replace(/[^A-Za-z0-9_.-]/g, '_');
    const outPath = path.join(outSampleDir, `${safeName}.${format}`);
    const tmpRawPath = path.join(TMP_DIR, `sample-${safeName}.raw.${opts.engine === 'edge' ? 'mp3' : 'wav'}`);

    console.log(`[${i + 1}/${voiceList.length}] Génération extrait : ${voiceName}`);
    try {
      if (opts.engine === 'gemini' || opts.engine === 'chirp3' || opts.engine === 'gpt4') {
        let wavBuffer;
        if (opts.engine === 'gemini') {
          wavBuffer = await generateGeminiWav(ttsAi, sampleParagraphs, 'default', { ...opts, voice: voiceName });
        } else if (opts.engine === 'chirp3') {
          wavBuffer = await generateChirp3Wav(chirp3Auth, sampleParagraphs, 'default', { ...opts, voice: voiceName });
        } else {
          wavBuffer = await generateOpenAiWav(openAiKey, sampleParagraphs, 'default', { ...opts, voice: voiceName });
        }

        if (format === 'wav' && (!opts.master || !hasFfmpeg)) {
          fs.writeFileSync(outPath, wavBuffer);
        } else {
          fs.writeFileSync(tmpRawPath, wavBuffer);
          transcodeWithFfmpeg(tmpRawPath, outPath, format, opts.master && hasFfmpeg);
          fs.unlinkSync(tmpRawPath);
        }
      } else {
        const txtPath = path.join(TMP_DIR, `sample-${safeName}.txt`);
        const edgeRate = toEdgeRateString(opts.rate, 'default');
        const edgePitch = opts.pitch || EDGE_PROSODY_BY_TONE.default.pitch;
        fs.writeFileSync(txtPath, sampleText, 'utf8');
        execFileSync(
          'edge-tts',
          ['--voice', voiceName, '--rate', edgeRate, '--pitch', edgePitch, '--file', txtPath, '--write-media', tmpRawPath],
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
      const dur = probeDurationSeconds(outPath, hasFfprobe);
      console.log(`  ✔ ${path.relative(process.cwd(), outPath)}${dur !== undefined ? ` (${dur}s)` : ''}`);
      if (i + 1 < voiceList.length && opts.delay > 0) {
        await sleep(opts.delay);
      }
    } catch (err) {
      console.error(`  ✖ Échec pour ${voiceName}:`, err?.message || err);
      if (fs.existsSync(tmpRawPath)) fs.unlinkSync(tmpRawPath);
      if (err instanceof DailyQuotaError) {
        console.error('  ⛔ Arrêt des extraits : le quota est épuisé.');
        break;
      }
    }
  }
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

  if (opts.listVoices) {
    await printAvailableVoices(opts);
    return;
  }

  if (opts.sampleVoices) {
    await runVoiceSamples(opts, format, hasFfmpeg, hasFfprobe);
    return;
  }

  const campaignCfg = CAMPAIGN_PROFILES[opts.campaign];
  const outDir = campaignCfg.outDir;

  if (opts.syncManifest) {
    syncManifestFromDisk(outDir, hasFfprobe);
    return;
  }

  console.log(
    `Campagne : ${campaignCfg.label} (${campaignCfg.id}) -> ${path.relative(process.cwd(), outDir)}/`
  );

  const allUnits = collectUnits(campaignCfg.data, opts.mode);
  const filteredUnits = allUnits.filter((u) => matchesOnlyFilter(u, opts.only));
  const manifest = loadManifest(outDir);

  const pendingUnits = filteredUnits.filter((u) => {
    if (opts.force) return true;
    const existing = manifest.tracks[u.id];
    if (existing?.file && fs.existsSync(path.join(outDir, existing.file))) {
      return false;
    }
    return !fs.existsSync(path.join(outDir, `${u.id}.${format}`));
  });

  const toProcess = pendingUnits.slice(0, opts.limit);
  const totalChars = toProcess.reduce(
    (sum, u) => sum + u.paragraphs.reduce((s, p) => s + p.raw.length, 0),
    0
  );

  const defaultVoice = resolveVoiceForTone('default', opts);
  const dreamVoice = resolveVoiceForTone('reve', opts);
  const menhirVoice = resolveVoiceForTone('menhir', opts);
  const voiceLabels = [
    `voix=${defaultVoice}`,
    dreamVoice !== defaultVoice ? `rêves/cauchemars=${dreamVoice}` : null,
    menhirVoice !== defaultVoice ? `menhir=${menhirVoice}` : null,
  ].filter(Boolean);
  const extraToneOverrides = Object.entries(opts.toneVoices)
    .filter(([t]) => !['default', 'reve', 'menhir'].includes(t))
    .map(([t, v]) => `${t}=${v === 'same' ? opts.voice : v}`);
  if (extraToneOverrides.length > 0) {
    voiceLabels.push(`tons(${extraToneOverrides.join(', ')})`);
  }

  const engineDetails = [
    opts.engine,
    opts.model,
    ...voiceLabels,
    `mastering=${opts.master && hasFfmpeg ? 'oui' : 'non'}`,
  ]
    .filter(Boolean)
    .join(' · ');
  console.log(`Moteur : ${engineDetails}`);
  if (opts.engine === 'chirp3') {
    const rateLabel = opts.rate ? `${parseRateMultiplier(opts.rate, 1.0)}x` : 'profil par ton (0.90–0.96x)';
    console.log(
      `Prosodie Chirp 3 : input=${opts.chirpInput}, speakingRate=${rateLabel}, pause=${opts.pauseMs}ms, ellipsis-pause=${opts.ellipsisPauseMs}ms`
    );
  } else if (opts.engine === 'edge') {
    console.log(
      `Prosodie Edge : rate=${opts.rate || 'profil par ton (-6% à -12%)'}, pitch=${opts.pitch || 'profil par ton (-2Hz à -7Hz)'}`
    );
  } else {
    console.log(
      `Prosodie ${opts.engine} : rate=${opts.rate || 'guidé par style'}, breath=${opts.engine === 'gemini' ? opts.breath : 'n/a'}${opts.style ? ', style=personnalisé' : ''}`
    );
  }
  console.log(`Entrées éligibles (${opts.mode}) : ${filteredUnits.length}`);
  console.log(`Déjà générées : ${filteredUnits.length - pendingUnits.length}`);
  console.log(`À générer dans ce batch : ${toProcess.length} (~${totalChars.toLocaleString('fr-FR')} caractères, format ${format})`);
  if (toProcess.length > 0) {
    const voiceCounts = new Map();
    for (const u of toProcess) {
      const v = resolveVoiceForTone(u.tone, opts);
      voiceCounts.set(v, (voiceCounts.get(v) || 0) + 1);
    }
    if (voiceCounts.size > 1) {
      const breakdown = Array.from(voiceCounts.entries())
        .map(([v, count]) => `${v} (${count})`)
        .join(', ');
      console.log(`Répartition par voix (batch) : ${breakdown}`);
    }
  }

  if (opts.dryRun) {
    console.log('\nAperçu des 3 premières pistes :');
    for (const u of toProcess.slice(0, 3)) {
      const trackVoice = resolveVoiceForTone(u.tone, opts);
      let preview = '';
      if (opts.engine === 'gemini') {
        preview = buildGeminiText(u.paragraphs, opts).slice(0, 260);
      } else if (opts.engine === 'chirp3') {
        const inputObj = buildChirp3Input(u.paragraphs, opts);
        const rate = resolveChirp3SpeakingRate(u.tone, opts);
        const body = inputObj.markup ?? inputObj.ssml ?? inputObj.text ?? '';
        preview = `[rate=${rate}] ${body.slice(0, 250)}`;
      } else {
        preview = u.paragraphs.map((p) => p.raw).join(' ').slice(0, 260);
      }
      console.log(`- [${u.id}] ${u.label} (${u.tone} · ${trackVoice})`);
      console.log(`  ${preview.replace(/\n/g, ' ')}…`);
    }
    return;
  }

  if (toProcess.length === 0) {
    console.log('Rien à générer.');
    return;
  }

  let ttsAi = null;
  let chirp3Auth = null;
  let openAiKey = '';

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
  } else if (opts.engine === 'chirp3') {
    chirp3Auth = resolveGoogleCloudAuth();
    if (!chirp3Auth) {
      console.error(
        'Erreur : authentification Google Cloud TTS absente. Définissez GOOGLE_CLOUD_TTS_API_KEY (ou GOOGLE_CLOUD_API_KEY / GOOGLE_CLOUD_ACCESS_TOKEN) dans .env.local.'
      );
      process.exit(1);
    }
  } else if (opts.engine === 'gpt4') {
    openAiKey = process.env.OPENAI_API_KEY || '';
    if (!openAiKey) {
      console.error(
        'Erreur : OPENAI_API_KEY est absente. Définissez-la dans .env.local (ignoré par git) ou dans votre shell.'
      );
      process.exit(1);
    }
  } else if (opts.engine === 'edge') {
    if (!hasCommand(EDGE_TTS_CMD)) {
      console.error('Erreur : la commande "edge-tts" est introuvable (installez-la avec: pip install edge-tts).');
      process.exit(1);
    }
  } else {
    console.error(`Moteur inconnu : ${opts.engine}`);
    process.exit(1);
  }

  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(TMP_DIR, { recursive: true });

  let generatedCount = 0;
  for (let i = 0; i < toProcess.length; i++) {
    const unit = toProcess[i];
    const trackVoice = resolveVoiceForTone(unit.tone, opts);
    const trackOpts = { ...opts, voice: trackVoice };
    const outFile = `${unit.id}.${format}`;
    const outPath = path.join(outDir, outFile);
    const tmpRawPath = path.join(TMP_DIR, `${campaignCfg.id}-${unit.id}.raw.${opts.engine === 'edge' ? 'mp3' : 'wav'}`);

    console.log(`[${i + 1}/${toProcess.length}] ${unit.id} — ${unit.label} [${trackVoice}]`);

    try {
      if (opts.engine === 'gemini' || opts.engine === 'chirp3' || opts.engine === 'gpt4') {
        let wavBuffer;
        if (opts.engine === 'gemini') {
          wavBuffer = await generateGeminiWav(ttsAi, unit.paragraphs, unit.tone, trackOpts);
        } else if (opts.engine === 'chirp3') {
          wavBuffer = await generateChirp3Wav(chirp3Auth, unit.paragraphs, unit.tone, trackOpts);
        } else {
          wavBuffer = await generateOpenAiWav(openAiKey, unit.paragraphs, unit.tone, trackOpts);
        }

        if (format === 'wav' && (!opts.master || !hasFfmpeg)) {
          fs.writeFileSync(outPath, wavBuffer);
        } else {
          fs.writeFileSync(tmpRawPath, wavBuffer);
          transcodeWithFfmpeg(tmpRawPath, outPath, format, opts.master && hasFfmpeg);
          fs.unlinkSync(tmpRawPath);
        }
      } else {
        const plainText = unit.paragraphs.map((p) => p.raw).join('\n\n');
        const txtPath = path.join(TMP_DIR, `${campaignCfg.id}-${unit.id}.txt`);
        const baseProsody = EDGE_PROSODY_BY_TONE[unit.tone] || EDGE_PROSODY_BY_TONE.default;
        const edgeRate = toEdgeRateString(opts.rate, unit.tone);
        const edgePitch = opts.pitch || baseProsody.pitch;
        fs.writeFileSync(txtPath, plainText, 'utf8');
        execFileSync(
          EDGE_TTS_CMD,
          [
            '--voice',
            trackVoice,
            '--rate',
            edgeRate,
            '--pitch',
            edgePitch,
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
        voice: trackVoice,
      };
      saveManifest(outDir, manifest);
      generatedCount++;

      if (i + 1 < toProcess.length && opts.delay > 0) {
        await sleep(opts.delay);
      }
    } catch (err) {
      console.error(`  ✖ Échec pour ${unit.id}:`, err?.message || err);
      if (fs.existsSync(tmpRawPath)) fs.unlinkSync(tmpRawPath);
      if (err instanceof DailyQuotaError) {
        console.error('  ⛔ Arrêt propre du batch : le manifeste conserve votre avancement, relancez après renouvellement du quota.');
        break;
      }
    }
  }

  console.log(`\nTerminé : ${generatedCount}/${toProcess.length} fichier(s) généré(s) dans ${path.relative(process.cwd(), outDir)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
