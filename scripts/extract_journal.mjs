import * as pdfjsLib from '../.tmp/extractor/node_modules/pdfjs-dist/legacy/build/pdf.mjs';
import { PNG } from '../.tmp/extractor/node_modules/pngjs/lib/png.js';
import fs from 'fs';
import path from 'path';

const CAMPAIGN_PROFILES = {
  avalon: {
    id: 'avalon',
    label: 'La Chute d’Avalon',
    pdfPaths: [
      'exploration-journal/FR_TG_CB_Journal_210x280mm_bleed5mm [200 pages]_lowres.pdf',
      'exploration-journal/FR_TG_CB_Journal_210x280mm_bleed5mm__200_pages__lowres.pdf',
      'public/assets/aistudio/FR_TG_CB_Journal_210x280mm_bleed5mm__200_pages__lowres_41af9988.pdf',
      '.tmp/journal.pdf',
    ],
    renderDir: '.tmp/render_150',
    outAssetsDir: 'public/journal-assets',
    assetWebPrefix: '/journal-assets',
    outDataFile: 'src/data/journalData.js',
    exportName: 'JOURNAL_DATA',
    preloadPages: 0,
    lieuxStartPage: 6,
    lieuxEndPage: 152,
    secretsStartPage: 155,
    secretsEndPage: 195,
    skipPages: new Set([153, 154, 189]),
    singleColPages: new Set([195]),
    finalEntryId: '801',
    wideBannerIds: new Set(['199']),
    legacyNormalize: true,
    boldFonts: new Set(['g_d0_f4', 'g_d0_f6', 'g_d0_f12']),
    italicFonts: new Set(['g_d0_f2', 'g_d0_f6', 'g_d0_f8', 'g_d0_f15']),
    titleFont: null,
    bannerMode: 'avalon',
    rectMinW: 235,
    rectMaxW: 270,
    rectMinH: 70,
    rectMaxH: 720,
    dialMinW: 60,
    dialMaxW: 300,
    dialMinH: 60,
    dialMaxH: 125,
    rasterMinW: 11,
    rasterMaxW: 18,
    rasterMinH: 11,
    rasterMaxH: 18,
    vectorMinPathLen: 0,
    skipEncounterVectors: false,
  },
  lk: {
    id: 'lk',
    label: 'Le Dernier Chevalier',
    pdfPaths: [
      'exploration-journal/FR_TG_SG_LK_Journal_210x280mm_bleeds5mm_[corrected_05_02_2025]_lowres.pdf',
      '.tmp/lk_journal.pdf',
    ],
    renderDir: '.tmp/render_lk_150',
    outAssetsDir: 'public/journal-assets/lk',
    assetWebPrefix: '/journal-assets/lk',
    outDataFile: 'src/data/journalDataLk.js',
    exportName: 'JOURNAL_DATA_LK',
    preloadPages: 15,
    lieuxStartPage: 16,
    lieuxEndPage: 130,
    secretsStartPage: 134,
    secretsEndPage: 197,
    skipPages: new Set([131, 132, 133, 185, 196]),
    singleColPages: new Set([197]),
    finalEntryId: '901',
    wideBannerIds: new Set(),
    legacyNormalize: false,
    boldFonts: new Set(['g_d0_f7', 'g_d0_f9']),
    italicFonts: new Set(['g_d0_f5']),
    titleFont: 'g_d0_f2',
    bannerMode: 'lk',
    rectMinW: 225,
    rectMaxW: 275,
    rectMinH: 25,
    rectMaxH: 720,
    dialMinW: 50,
    dialMaxW: 300,
    dialMinH: 50,
    dialMaxH: 135,
    rasterMinW: 8.5,
    rasterMaxW: 18,
    rasterMinH: 8.5,
    rasterMaxH: 18,
    vectorMinPathLen: 200,
    skipEncounterVectors: true,
  },
  aol: {
    id: 'aol',
    label: 'L’Âge des Légendes',
    pdfPaths: [
      'exploration-journal/FR - TG_AoL_Journal_210x280mm_bleeds5mm [corrected_23_06_2025]_lowres.pdf',
      '.tmp/aol_journal.pdf',
    ],
    renderDir: '.tmp/render_aol_150',
    outAssetsDir: 'public/journal-assets/aol',
    assetWebPrefix: '/journal-assets/aol',
    outDataFile: 'src/data/journalDataAol.js',
    exportName: 'JOURNAL_DATA_AOL',
    preloadPages: 11,
    lieuxStartPage: 12,
    lieuxEndPage: 147,
    secretsStartPage: 149,
    secretsEndPage: 199,
    skipPages: new Set([148]),
    singleColPages: new Set([199]),
    finalEntryId: '901',
    wideBannerIds: new Set(),
    legacyNormalize: false,
    boldFonts: new Set(['g_d0_f6']),
    italicFonts: new Set(['g_d0_f4', 'g_d0_f27']),
    titleFont: null,
    titleFonts: new Set(['g_d0_f2', 'g_d0_f15', 'g_d0_f16']),
    bannerMode: 'lk',
    rectMinW: 225,
    rectMaxW: 275,
    rectMinH: 25,
    rectMaxH: 720,
    dialMinW: 50,
    dialMaxW: 300,
    dialMinH: 50,
    dialMaxH: 146,
    rasterMinW: 7.0,
    rasterMaxW: 18,
    rasterMinH: 8.5,
    rasterMaxH: 18,
    vectorMinPathLen: 200,
    skipEncounterVectors: true,
  },
  rd: {
    id: 'rd',
    label: 'La Mort Rouge',
    pdfPaths: [
      'exploration-journal/FR_TG_ADD_RD_Journal_210x280mm_bleeds5mm [120 pages]_lowres.pdf',
      '.tmp/rd_journal.pdf',
    ],
    renderDir: '.tmp/render_rd_150',
    outAssetsDir: 'public/journal-assets/rd',
    assetWebPrefix: '/journal-assets/rd',
    outDataFile: 'src/data/journalDataRd.js',
    exportName: 'JOURNAL_DATA_RD',
    preloadPages: 7,
    lieuxStartPage: 8,
    lieuxEndPage: 85,
    secretsStartPage: 87,
    secretsEndPage: 119,
    skipPages: new Set([86]),
    singleColPages: new Set([119]),
    finalEntryId: '901',
    wideBannerIds: new Set(),
    legacyNormalize: false,
    boldFonts: new Set(['g_d0_f6']),
    italicFonts: new Set(['g_d0_f8']),
    titleFont: null,
    titleFonts: new Set(['g_d0_f2']),
    bannerMode: 'rd',
    rectMinW: 225,
    rectMaxW: 275,
    rectMinH: 25,
    rectMaxH: 720,
    dialMinW: 50,
    dialMaxW: 110,
    dialMinH: 48,
    dialMaxH: 100,
    rasterMinW: 7.0,
    rasterMaxW: 18,
    rasterMinH: 8.5,
    rasterMaxH: 18,
    vectorMinPathLen: 200,
    skipEncounterVectors: true,
  },
};

function parseCliArgs(argv) {
  let campaign = 'avalon';
  for (const arg of argv) {
    if (arg === '--help' || arg === '-h') {
      console.log(`Usage: node scripts/extract_journal.mjs [--campaign=avalon|lk|aol|rd]`);
      process.exit(0);
    }
    if (arg.startsWith('--campaign=')) {
      campaign = arg.slice('--campaign='.length).trim().toLowerCase();
    }
  }
  const profile = CAMPAIGN_PROFILES[campaign];
  if (!profile) {
    console.error(`Unknown campaign "${campaign}". Valid values: ${Object.keys(CAMPAIGN_PROFILES).join(', ')}`);
    process.exit(1);
  }
  return profile;
}

const profile = parseCliArgs(process.argv.slice(2));
const PDF_PATH = profile.pdfPaths.find((p) => fs.existsSync(p));
if (!PDF_PATH) {
  console.error(`Missing PDF for campaign "${profile.id}". Checked: ${profile.pdfPaths.join(', ')}`);
  process.exit(1);
}
const RENDER_DIR = profile.renderDir;
if (!fs.existsSync(RENDER_DIR)) {
  console.error(`Missing rendered PNG directory "${RENDER_DIR}" for campaign "${profile.id}".`);
  process.exit(1);
}
const OUT_ASSETS = profile.outAssetsDir;
const ASSET_PREFIX = profile.assetWebPrefix;
const OUT_DATA = profile.outDataFile;
const SCALE = 150 / 72; // ~2.083333

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

ensureDir(path.join(OUT_ASSETS, 'icons'));
ensureDir(path.join(OUT_ASSETS, 'locations'));
ensureDir(path.join(OUT_ASSETS, 'dials'));
ensureDir(path.join(OUT_ASSETS, 'encounters'));
ensureDir(path.dirname(OUT_DATA));

function mulMat(m1, m2) {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

const AOL_F13_FIXES = new Map([
  ['àݑl’\x7Frdre ݑ ܴ', 'à l’Ordre « '],
  ['ŉasse', 'Chasse'],
  ['ݑ܋ݑܵݑau renŉir', 'au Menhir » :'],
  ['àݑl’\x7Frdre ܴ', 'à l’Ordre «'],
  ['܋ݑܵݑeconơuĮte¦ݑ', 'Reconquête » :'],
  ['܋ݑܵݑl’Nommeݑà', 'à l’Homme » :'],
]);

function normalizeChars(s, fontName = '') {
  if (profile.id === 'aol') {
    if (fontName === 'g_d0_f13' && AOL_F13_FIXES.has(s)) {
      return AOL_F13_FIXES.get(s);
    }
    return s.replace(/®/g, 'ch').replace(/\u00a0/g, ' ');
  }
  if (!profile.legacyNormalize) {
    return s.replace(/\u00a0/g, ' ');
  }
  return s
    .replace(/Ã/g, 'U')
    .replace(/Ğ/g, 'ç')
    .replace(/fǴ/g, 'ff')
    .replace(/Ǵ/g, 'fl')
    .replace(/ܤ/g, ')')
    .replace(/ܣ/g, '(')
    .replace(/ǡ/g, 'x')
    .replace(/ܫ/g, '–')
    .replace(/ǋ/g, 'ù')
    .replace(/ǃ/g, 'û')
    .replace(/ܗ/g, ';')
    .replace(/ƞ/g, 'œ')
    .replace(/ſ/g, 'ô')
    .replace(/›/g, '’')
    .replace(/ݯ/g, '+')
    .replace(/ݶ/g, '+')
    .replace(/\u00a0/g, ' ');
}

const HYPHEN_PREFIXES = new Set([
  'grand-', 'peut-', 'non-', 'demi-', 'sous-', 'mi-', 'quasi-', 'semi-',
  'anti-', 'contre-', 'entre-', 'vice-', 'beau-', 'belle-', 'petit-', 'haut-', 'bas-',
  'franc-', 'libre-', 'court-', 'long-', 'plein-', 'tout-', 'avant-', 'après-',
  'arrière-', 'saint-', 'sainte-', 'jean-', 'quelques-', 'aujourd-', 'là-', 'ci-',
  'au-', 'par-', 'sans-', 'bois-', 'point-', 'nid-',
  'blanc-', 'tord-', 'visage-', 'cuanacht-', 'loin-', 'mor-',
  'quelqu’', 'c’est-', 'porte-', 'garde-', 'maître-', 'mort-',
  'double-', 'trois-', 'quatre-', 'deux-', 'cinq-', 'six-', 'sept-', 'huit-', 'neuf-', 'dix-',
  'cent-', 'mille-', 'vieux-', 'vieille-', 'jeune-', 'bon-', 'bonne-', 'mal-', 'bien-', 'faux-', 'fausse-',
  'vis-', 'rez-', 'va-', 'coupe-', 'passe-', 'tire-', 'casse-', 'brise-',
  'chasse-', 'lave-', 'garde-', 'monte-', 'pousse-', 'serre-', 'taille-', 'tue-',
  'perce-', 'cache-', 'crève-', 'bouche-', 'mange-', 'chef-', 'arc-', 'nord-',
  'sud-', 'est-', 'ouest-', 'moyen-', 'basse-', 'haute-', 'prenez-', 'allez-',
  'donnez-', 'faites-', 'dites-', 'voyez-', 'laissez-', 'suivez-', 'posez-',
  'tentez-', 'essayez-', 'demandez-', 'rendez-', 'retournez-', 'reposez-', 'montez-',
  'descendez-', 'ouvrez-', 'fermez-', 'frappez-', 'aidez-', 'fuyez-', 'restez-',
  'partez-', 'entrez-', 'sortez-', 'cherchez-', 'utilisez-', 'payez-', 'gagnez-',
  'perdez-', 'lancez-', 'ajoutez-', 'placez-', 'retirez-', 'remettez-', 'défaussez-',
  'piochez-', 'mélangez-', 'regardez-', 'écoutez-', 'parlez-', 'observez-', 'examinez-',
  'fouillez-', 'grimpez-', 'sautez-', 'nagez-', 'traversez-', 'contournez-', 'approchez-',
  'reculez-', 'avancez-', 'continuez-', 'arrêtez-', 'acceptez-', 'refusez-', 'méfiez-',
  'hâtez-', 'rappelez-', 'souvenez-', 'préparez-', 'protégez-', 'défendez-', 'attaquez-',
  'combattez-', 'frayez-', 'faufilez-', 'glissez-', 'plongez-', 'rampez-', 'courez-',
  'marchez-', 'escaladez-', 'enfoncez-', 'remontez-', 'dirigez-', 'empruntez-',
  'choisissez-', 'résolvez-', 'rebroussez-', 'déliez-', 'détroussez-', 'exécutez-',
  'explorez-', 'trouvez-', 'enquérez-', 'renseignez-', 'convainquez-', 'persuadez-',
  'brandissez-', 'sacrifiez-', 'buvez-', 'récoltez-', 'ramassez-', 'attrapez-',
  'saisissez-', 'brûlez-', 'détruisez-', 'coupez-', 'tranchez-', 'arrachez-',
  'tailladez-', 'creusez-', 'repoussez-', 'insistez-', 'ignorez-', 'déchirez-',
  'savez-', 'avez-', 'êtes-', 'pouvez-', 'devez-', 'voulez-'
]);

function shouldJoinHyphen(prevWord, nextWord) {
  if (!prevWord || !nextWord) return false;
  const lowPrev = prevWord.toLowerCase();
  const lowNext = nextWord.toLowerCase();
  if (!/[a-zàâäéèêëîïôöùûüçœ]-$/.test(lowPrev)) return false;
  if (!/^[a-zàâäéèêëîïôöùûüçœ]/.test(lowNext)) return false;
  if (lowNext.startsWith('t-') || /^(il|elle|on|ils|elles|vous|nous|je|tu|le|la|les|lui|leur|en|y|moi|toi|ci|là|même|mêmes|être|contre)$/.test(lowNext.replace(/[.,;:!?»)]+$/, ''))) {
    return false;
  }
  const barePrev = lowPrev.replace(/^[ldnsjcmtqu]’/, '');
  if (barePrev === 'ci-') {
    return !/^(après|contre|dessous|dessus|devant|gît|inclus|joint)\b/i.test(lowNext);
  }
  if (HYPHEN_PREFIXES.has(barePrev) && !/^(?:au-|par-|mi-|est-|mor-|loin-|va-|bon-|ex-|de-|en-|re-|mal-|bien-)$/.test(barePrev)) {
    return false;
  }
  if (/^(?:blanc-|nid-|ci-|dois-|est-|peut-)$/.test(barePrev)) return false;
  return true;
}

function pathToSvgD(arr, tx, ty, sx, sy) {
  let d = '';
  let i = 0;
  while (i < arr.length) {
    const op = arr[i++];
    if (op === 0) {
      const x = (arr[i++] * sx + tx).toFixed(2);
      const y = (-(arr[i++] * sy + ty)).toFixed(2);
      d += `M${x},${y}`;
    } else if (op === 1) {
      const x = (arr[i++] * sx + tx).toFixed(2);
      const y = (-(arr[i++] * sy + ty)).toFixed(2);
      d += `L${x},${y}`;
    } else if (op === 2) {
      const x1 = (arr[i++] * sx + tx).toFixed(2);
      const y1 = (-(arr[i++] * sy + ty)).toFixed(2);
      const x2 = (arr[i++] * sx + tx).toFixed(2);
      const y2 = (-(arr[i++] * sy + ty)).toFixed(2);
      const x3 = (arr[i++] * sx + tx).toFixed(2);
      const y3 = (-(arr[i++] * sy + ty)).toFixed(2);
      d += `C${x1},${y1} ${x2},${y2} ${x3},${y3}`;
    } else if (op === 3) {
      i += 4;
    } else if (op === 4) {
      d += 'Z';
    }
  }
  return d;
}

function getRgbSig(obj) {
  const { width, height, data: buf, kind } = obj;
  const step = kind === 2 ? 3 : kind === 3 ? 4 : 0;
  if (!step || !buf || buf.length < width * height * step) return null;
  let rSum = 0, gSum = 0, bSum = 0, n = width * height;
  for (let i = 0; i < n; i++) {
    rSum += buf[i * step];
    gSum += buf[i * step + 1];
    bSum += buf[i * step + 2];
  }
  return { r: rSum / n, g: gSum / n, b: bSum / n, w: width, h: height };
}

function classifyRasterIconAvalon(obj) {
  const s = getRgbSig(obj);
  if (!s) return null;
  if (s.r > 220 && s.g > 220 && s.b > 220) return null;
  if (s.r < 35 && s.g < 35 && s.b < 35) return null;
  if (s.r > s.g + 40 && s.r > s.b + 40) {
    const step = obj.kind === 2 ? 3 : 4;
    const cx = Math.floor(obj.width / 2), cy = Math.floor(obj.height / 2);
    const idx = (cy * obj.width + cx) * step;
    const cr = obj.data[idx], cg = obj.data[idx + 1], cb = obj.data[idx + 2];
    if (cr < 80 && cg < 80 && cb < 80) return 'sante';
    if (cr > 140 && cg < 80) return 'marqueur';
    return 'sante';
  }
  if (s.g > s.r + 15 && s.g > s.b + 10) return 'energie';
  if (s.b >= s.g && s.r >= s.g && s.b > 60) return 'terreur';
  return null;
}

function classifyRasterIconLk(obj) {
  const s = getRgbSig(obj);
  if (!s) return null;
  if (s.r > 220 && s.g > 220 && s.b > 220) return null;
  if (s.r < 35 && s.g < 35 && s.b < 35) return null;

  const step = obj.kind === 2 ? 3 : 4;
  const cx = Math.floor(obj.width / 2), cy = Math.floor(obj.height / 2);
  const idx = (cy * obj.width + cx) * step;
  const cr = obj.data[idx], cg = obj.data[idx + 1], cb = obj.data[idx + 2];

  // Exclude blank grey filler rectangles (e.g. p37 17x10 uniform grey)
  if (Math.abs(s.r - cr) < 15 && Math.abs(s.g - cg) < 15 && Math.abs(s.b - cb) < 15 && s.r > 170) {
    return null;
  }

  // Symbole Menhir (dark round purple-grey disk with bright white center pillar)
  if (s.r < 150 && s.g < 140 && s.b < 140 && cr > 220 && cg > 220 && cb > 220) {
    return 'menhir_sym';
  }
  // Dégât rouge (light background, vivid red slash center)
  if (s.r > 195 && s.g > 185 && cr > 150 && cg < 85 && cb < 85) {
    return 'degats_rouge';
  }
  // Dégât noir/gris (light background, dark slash center)
  if (s.r > 190 && s.g > 190 && s.b > 190 && cr < 85 && cg < 85 && cb < 85) {
    return 'degats';
  }
  // Bonus d'attaque (flèche vers le haut)
  if (s.r >= 165 && s.r < 195 && Math.abs(s.r - s.g) < 10 && Math.abs(s.r - s.b) < 10 && cr < 80) {
    return 'fleche_haut';
  }
  // Santé (cœur rouge) vs Marqueur de combat (cube rouge vif)
  if (s.r > s.g + 40 && s.r > s.b + 40) {
    if (cr > 140 && cg < 85 && cb < 85) return 'marqueur';
    return 'sante';
  }
  // Énergie (coureur vert)
  if (s.g > s.r + 10 && s.g > s.b + 8) {
    return 'energie';
  }
  // Terreur (silhouette violette)
  if (s.b >= s.g + 5 && s.r >= s.g + 5 && s.b > 60 && s.r < 170) {
    return 'terreur';
  }
  return null;
}

function classifyRasterIconAol(obj) {
  const s = getRgbSig(obj);
  if (!s) return null;
  if (s.r > 220 && s.g > 220 && s.b > 220) return null;
  if (s.r < 35 && s.g < 35 && s.b < 35) return null;

  const step = obj.kind === 2 ? 3 : 4;
  const cx = Math.floor(obj.width / 2), cy = Math.floor(obj.height / 2);
  const idx = (cy * obj.width + cx) * step;
  const cr = obj.data[idx], cg = obj.data[idx + 1], cb = obj.data[idx + 2];

  // Exclude blank grey filler rectangles
  if (Math.abs(s.r - cr) < 15 && Math.abs(s.g - cg) < 15 && Math.abs(s.b - cb) < 15 && s.r > 170) {
    return null;
  }

  // Symbole Éclair (narrow grey bolt ~9x16 px)
  if (s.w < 12 && Math.abs(s.r - s.g) < 10 && Math.abs(s.r - s.b) < 10 && s.r >= 130 && s.r < 170 && cr < 70) {
    return 'eclair';
  }
  // Flèche vers le haut (affinité / bonus)
  if (s.r >= 165 && s.r < 195 && Math.abs(s.r - s.g) < 10 && Math.abs(s.r - s.b) < 10 && cr < 80) {
    return 'fleche_haut';
  }
  // Santé (cœur rouge) vs Marqueur de combat (cube rouge vif)
  if (s.r > s.g + 35 && s.r > s.b + 35) {
    if (cr > 140 && cg < 85 && cb < 85) return 'marqueur';
    return 'sante';
  }
  // Énergie (coureur vert)
  if (s.g > s.r + 10 && s.g > s.b + 8) {
    return 'energie';
  }
  // Terreur (silhouette violette)
  if (s.b >= s.g + 5 && s.r >= s.g + 5 && s.b > 60 && s.r < 170) {
    return 'terreur';
  }
  return null;
}

function classifyRasterIcon(obj) {
  if (profile.id === 'lk') return classifyRasterIconLk(obj);
  if (profile.id === 'aol' || profile.id === 'rd') return classifyRasterIconAol(obj);
  return classifyRasterIconAvalon(obj);
}

function saveObjAsPng(obj, outPath) {
  const { width, height, data: buf, kind } = obj;
  const step = kind === 2 ? 3 : 4;
  const png = new PNG({ width, height });
  for (let i = 0; i < width * height; i++) {
    png.data[i * 4] = buf[i * step];
    png.data[i * 4 + 1] = buf[i * step + 1];
    png.data[i * 4 + 2] = buf[i * step + 2];
    png.data[i * 4 + 3] = step === 4 ? buf[i * step + 3] : 255;
  }
  fs.writeFileSync(outPath, PNG.sync.write(png));
}

const pagePngCache = new Map();
function getPagePng(p) {
  if (!pagePngCache.has(p)) {
    const file = path.join(RENDER_DIR, `p${String(p).padStart(3, '0')}.png`);
    const png = PNG.sync.read(fs.readFileSync(file));
    if (pagePngCache.size > 8) {
      const firstKey = pagePngCache.keys().next().value;
      pagePngCache.delete(firstKey);
    }
    pagePngCache.set(p, png);
  }
  return pagePngCache.get(p);
}

function cropPagePng(p, pdfBox, vpHeight, outPath, rotate180 = false) {
  const src = getPagePng(p);
  const x1 = Math.max(0, Math.floor(pdfBox.x1 * SCALE));
  const y1 = Math.max(0, Math.floor(pdfBox.y1 * SCALE));
  const x2 = Math.min(src.width, Math.ceil(pdfBox.x2 * SCALE));
  const y2 = Math.min(src.height, Math.ceil(pdfBox.y2 * SCALE));
  const w = Math.max(1, x2 - x1);
  const h = Math.max(1, y2 - y1);
  const out = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const si = ((y1 + y) * src.width + (x1 + x)) * 4;
      const dx = rotate180 ? w - 1 - x : x;
      const dy = rotate180 ? h - 1 - y : y;
      const di = (dy * w + dx) * 4;
      out.data[di] = src.data[si];
      out.data[di + 1] = src.data[si + 1];
      out.data[di + 2] = src.data[si + 2];
      out.data[di + 3] = 255;
    }
  }
  fs.writeFileSync(outPath, PNG.sync.write(out));
}

const iconsRegistry = {
  sante: { kind: 'img', src: `${ASSET_PREFIX}/icons/sante.png`, label: 'Santé' },
  energie: { kind: 'img', src: `${ASSET_PREFIX}/icons/energie.png`, label: 'Énergie' },
  terreur: { kind: 'img', src: `${ASSET_PREFIX}/icons/terreur.png`, label: 'Terreur' },
  marqueur: { kind: 'img', src: `${ASSET_PREFIX}/icons/marqueur.png`, label: 'Marqueur de combat' },
};
if (profile.id === 'lk') {
  iconsRegistry.menhir_sym = { kind: 'img', src: `${ASSET_PREFIX}/icons/menhir_sym.png`, label: 'Symbole Menhir' };
  iconsRegistry.degats = { kind: 'img', src: `${ASSET_PREFIX}/icons/degats.png`, label: 'Dégât' };
  iconsRegistry.degats_rouge = { kind: 'img', src: `${ASSET_PREFIX}/icons/degats_rouge.png`, label: 'Dégât rouge' };
  iconsRegistry.fleche_haut = { kind: 'img', src: `${ASSET_PREFIX}/icons/fleche_haut.png`, label: 'Bonus d’attaque' };
} else if (profile.id === 'aol') {
  iconsRegistry.eclair = { kind: 'img', src: `${ASSET_PREFIX}/icons/eclair.png`, label: 'Symbole Éclair' };
  iconsRegistry.fleche_haut = { kind: 'img', src: `${ASSET_PREFIX}/icons/fleche_haut.png`, label: 'Bonus d’affinité' };
} else if (profile.id === 'rd') {
  delete iconsRegistry.marqueur;
  iconsRegistry.eclair = { kind: 'img', src: `${ASSET_PREFIX}/icons/eclair.png`, label: 'Symbole Éclair' };
}

const savedRasterSizes = new Map();
const vectorKeyToId = new Map();

function classifyVectorSignature(paths, w, h) {
  const maxLen = Math.max(...paths.map((p) => p.d.length));
  if (profile.id === 'lk') {
    if (w < 14 && maxLen >= 6800 && maxLen <= 8200) return { id: 'courage', label: 'Courage' };
    if (w >= 15.5 && maxLen >= 3000 && maxLen <= 4500) return { id: 'pratique', label: 'Pratique' };
    if (w >= 15.5 && maxLen >= 6000 && maxLen <= 7300) return { id: 'agression', label: 'Agression' };
    if (w >= 14.5 && w <= 15.6 && maxLen >= 7400 && maxLen <= 8400) return { id: 'empathie', label: 'Empathie' };
    if (w >= 14.0 && w <= 15.3 && maxLen >= 8450 && maxLen <= 9800) return { id: 'spiritualite', label: 'Spiritualité' };
    if (w < 11 && maxLen >= 12000 && maxLen <= 14500) return { id: 'prudence', label: 'Prudence' };
    if (w >= 12.5 && w <= 14.3 && maxLen >= 4200 && maxLen <= 5500) return { id: 'combat', label: 'Symbole Combat' };
  } else if (profile.id === 'aol' || profile.id === 'rd') {
    if (w >= 15.5 && maxLen >= 500 && maxLen <= 1200) return { id: 'puissance_militaire', label: 'Puissance Militaire' };
    if (w >= 15.5 && maxLen >= 3000 && maxLen <= 4500) return { id: 'pratique', label: 'Pratique' };
    if (w >= 15.5 && maxLen >= 6000 && maxLen <= 7400) return { id: 'agression', label: 'Agression' };
    if (w < 14.2 && h < 12.5 && maxLen >= 7000 && maxLen <= 8200) return { id: 'courage', label: 'Courage' };
    if (w >= 14.5 && w <= 15.6 && maxLen >= 7400 && maxLen <= 8450) return { id: 'empathie', label: 'Empathie' };
    if (w >= 14.0 && w <= 15.3 && maxLen >= 8500 && maxLen <= 9800) return { id: 'spiritualite', label: 'Spiritualité' };
    if (w < 11 && maxLen >= 12000 && maxLen <= 14500) return { id: 'prudence', label: 'Prudence' };
  } else {
    if (maxLen > 7500 && maxLen < 8600) return { id: 'empathie', label: 'Empathie / Charisme' };
    if (maxLen > 8700 && maxLen < 9600) return { id: 'prudence', label: 'Prudence' };
    if (maxLen > 6400 && maxLen < 7200) return { id: 'agression', label: 'Agression' };
    if (maxLen > 3200 && maxLen < 4200) return { id: 'courage', label: 'Courage' };
    if (maxLen > 10500 && maxLen < 12000) return { id: 'journal', label: 'Journal d’exploration' };
    if (w >= 11 && w <= 15 && h >= 8 && h <= 12 && maxLen < 3200) return { id: 'pratique', label: 'Pratique' };
  }
  const key = `${Math.round(w)}x${Math.round(h)}_${Math.round(maxLen / 100)}`;
  if (!vectorKeyToId.has(key)) {
    const id = `sym_${vectorKeyToId.size + 1}`;
    vectorKeyToId.set(key, { id, label: 'Caractéristique' });
  }
  return vectorKeyToId.get(key);
}

function insideBox(x, y, box, pad = 2) {
  return x >= box.x1 - pad && x <= box.x2 + pad && y >= box.y1 - pad && y <= box.y2 + pad;
}

const pdfBytes = new Uint8Array(fs.readFileSync(PDF_PATH));
const doc = await pdfjsLib.getDocument({ data: pdfBytes, verbosity: 0 }).promise;

if (profile.preloadPages > 0) {
  console.log(`Preloading pages 1..${profile.preloadPages} to stabilize PDF font IDs...`);
  for (let p = 1; p <= profile.preloadPages; p++) {
    const pg = await doc.getPage(p);
    await pg.getTextContent();
  }
}

// Helper to parse one PDF page into structured primitives
async function analyzePage(p) {
  const page = await doc.getPage(p);
  const vp = page.getViewport({ scale: 1 });
  const content = await page.getTextContent();
  const ops = await page.getOperatorList();

  // 1. Find Location Tab IDs (x < 42 or x > 582) sorted top-to-bottom
  const tabEntries = [];
  for (const it of content.items) {
    const x = Math.round(it.transform[4]);
    const y = Math.round(vp.height - it.transform[5]);
    const h = Math.round(it.height);
    if ((x < 42 || x > 582) && y > 35 && y < 760 && h >= 15 && /^\d{3}$/.test(it.str.trim())) {
      if (!tabEntries.some((t) => t.id === it.str.trim() && Math.abs(t.y - y) < 20)) {
        tabEntries.push({ id: it.str.trim(), y });
      }
    }
  }
  tabEntries.sort((a, b) => a.y - b.y);
  const tabId = tabEntries[0]?.id || null;

  // 2. Collect operators: encounter cards, rounded boxes (for RÊVE/CAUCHEMAR/MENHIR), raster images, vector paths
  let ctm = [1, 0, 0, 1, 0, 0];
  const stack = [];
  let fillColor = '#2c2e35';

  const encounterBoxes = [];
  const rawRects = [];
  const rawImages = [];
  const vectorIcons = [];
  let introBox = null;
  const introBoxes = [];

  // Precollect text baselines to validate inline icons & deduplicate overprinted text items
  const seenText = new Set();
  const seenTextByXY = new Map();
  const textItems = [];
  for (const it of content.items) {
    if (!it.str || it.str.length === 0) continue;
    const x = it.transform[4];
    const y = vp.height - it.transform[5];
    if (x < 42 || x > 582) continue;
    const str = normalizeChars(it.str, it.fontName);
    const neg = it.transform[0] < 0;
    const dedupKey = `${Math.round(x)}_${Math.round(y)}_${neg ? 'n' : 'p'}_${str}`;
    if (seenText.has(dedupKey)) continue;
    seenText.add(dedupKey);
    const xyKey = `${Math.round(x)}_${Math.round(y)}_${neg ? 'n' : 'p'}`;
    const prevIdx = seenTextByXY.get(xyKey);
    if (profile.id === 'aol' && prevIdx !== undefined && str.trim()) {
      const prevItem = textItems[prevIdx];
      if (prevItem.str.startsWith(str)) continue;
      if (str.startsWith(prevItem.str)) {
        textItems[prevIdx] = { x, y, w: it.width, h: it.height, font: it.fontName, str, neg };
        continue;
      }
    }
    const itemIdx = textItems.length;
    if (str.trim() && prevIdx === undefined) seenTextByXY.set(xyKey, itemIdx);
    textItems.push({ x, y, w: it.width, h: it.height, font: it.fontName, str, neg });
  }

  for (let i = 0; i < ops.fnArray.length; i++) {
    const fn = ops.fnArray[i];
    const args = ops.argsArray[i];
    if (fn === pdfjsLib.OPS.save) stack.push([...ctm]);
    else if (fn === pdfjsLib.OPS.restore) ctm = stack.pop() || [1, 0, 0, 1, 0, 0];
    else if (fn === pdfjsLib.OPS.transform) ctm = mulMat(ctm, args);
    else if (fn === pdfjsLib.OPS.setFillRGBColor) {
      if (typeof args[0] === 'string') fillColor = args[0];
    } else if (fn === pdfjsLib.OPS.paintImageXObject) {
      const name = args[0];
      const pts = [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ].map(([u, v]) => [ctm[0] * u + ctm[2] * v + ctm[4], vp.height - (ctm[1] * u + ctm[3] * v + ctm[5])]);
      const xs = pts.map((pt) => pt[0]);
      const ys = pts.map((pt) => pt[1]);
      const x = Math.min(...xs);
      const y = Math.min(...ys);
      const w = Math.max(...xs) - x;
      const h = Math.max(...ys) - y;
      if (w > 580 && h > 780) continue; // full page bg
      const encMaxX = profile.id === 'aol' || profile.id === 'rd' ? 594 : 590;
      if (x >= 578 && x <= encMaxX && w >= 16 && w <= 26 && h >= 240 && h <= 260) {
        encounterBoxes.push({ x1: 418, y1: Math.max(20, y - 12), x2: 608, y2: Math.min(805, y + 265), p });
      }
      let obj = null;
      try {
        obj = page.objs.get(name);
      } catch {}
      rawImages.push({ name, x, y, w, h, obj });
    } else if (fn === pdfjsLib.OPS.constructPath && args[2]) {
      const mm = args[2];
      const pw = (mm[2] - mm[0]) * Math.hypot(ctm[0], ctm[1]);
      const ph = (mm[3] - mm[1]) * Math.hypot(ctm[2], ctm[3]);
      const bx1 = mm[0] * ctm[0] + ctm[4];
      const bx2 = mm[2] * ctm[0] + ctm[4];
      const by1 = vp.height - (mm[3] * ctm[3] + ctm[5]);
      const by2 = vp.height - (mm[1] * ctm[3] + ctm[5]);
      const bMinX = Math.min(bx1, bx2);
      const bMaxX = Math.max(bx1, bx2);
      const bMinY = Math.min(by1, by2);
      const bMaxY = Math.max(by1, by2);
      if (pw >= 480 && ph >= 50 && ph <= 600) {
        introBoxes.push({ x1: bMinX, y1: bMinY, x2: bMaxX, y2: bMaxY });
        if (bMinY >= 30 && bMinY <= 60) {
          if (!introBox || bMaxX - bMinX > introBox.x2 - introBox.x1) {
            introBox = { x1: bMinX, y1: bMinY, x2: bMaxX, y2: bMaxY };
          }
        }
      }
      if (
        pw >= profile.rectMinW &&
        pw <= profile.rectMaxW &&
        ph >= profile.rectMinH &&
        ph <= profile.rectMaxH &&
        bMinX > 40 &&
        bMaxX < 590
      ) {
        rawRects.push({ x1: bMinX, y1: bMinY, x2: bMaxX, y2: bMaxY });
      }
    } else if (
      fn === pdfjsLib.OPS.clip &&
      i + 1 < ops.fnArray.length &&
      ops.fnArray[i + 1] === pdfjsLib.OPS.constructPath
    ) {
      const mm = ops.argsArray[i + 1][2];
      if (!mm) continue;
      const w = (mm[2] - mm[0]) * Math.hypot(ctm[0], ctm[1]);
      const h = (mm[3] - mm[1]) * Math.hypot(ctm[2], ctm[3]);
      if (w >= 8 && w <= 22 && h >= 8 && h <= 22) {
        const bx = mm[0] * ctm[0] + ctm[4];
        const by = vp.height - (mm[3] * ctm[3] + ctm[5]);
        if (profile.skipEncounterVectors && encounterBoxes.some((eb) => insideBox(bx, by, eb, 4))) {
          continue;
        }
        const nearText = textItems.some((t) => Math.abs(by + h - t.y) < 10 && Math.abs(bx - t.x) < 260);
        if (!nearText) continue;
        let depth = 1;
        let subCtm = [...ctm];
        const subStack = [];
        let subFill = fillColor;
        const paths = [];
        for (let j = i + 2; j < ops.fnArray.length && depth > 0; j++) {
          const sfn = ops.fnArray[j];
          const sarg = ops.argsArray[j];
          if (sfn === pdfjsLib.OPS.save) {
            depth++;
            subStack.push([...subCtm]);
          } else if (sfn === pdfjsLib.OPS.restore) {
            depth--;
            subCtm = subStack.pop() || [...ctm];
          } else if (sfn === pdfjsLib.OPS.transform) {
            subCtm = mulMat(subCtm, sarg);
          } else if (sfn === pdfjsLib.OPS.setFillRGBColor && typeof sarg[0] === 'string') {
            subFill = sarg[0];
          } else if (sfn === pdfjsLib.OPS.constructPath && sarg[1]?.[0]) {
            const pmm = sarg[2];
            if (pmm && pmm[2] - pmm[0] < 0.2 && pmm[3] - pmm[1] < 0.2) continue;
            if (subFill.toLowerCase() === '#fff4e6') continue;
            const relTx = subCtm[4] - (mm[0] * ctm[0] + ctm[4]);
            const relTy = subCtm[5] - (mm[3] * ctm[3] + ctm[5]);
            const d = pathToSvgD(sarg[1][0], relTx, relTy, subCtm[0], subCtm[3]);
            if (d.length > 20) paths.push({ d, fill: subFill });
          }
        }
        if (paths.length > 0) {
          const maxPathLen = Math.max(...paths.map((pt) => pt.d.length));
          if (maxPathLen < profile.vectorMinPathLen) continue;
          const info = classifyVectorSignature(paths, w, h);
          if (!iconsRegistry[info.id]) {
            iconsRegistry[info.id] = {
              kind: 'svg',
              viewBox: `0 0 ${w.toFixed(1)} ${h.toFixed(1)}`,
              paths: paths.map((pt) => ({ d: pt.d })),
              label: info.label,
            };
          }
          vectorIcons.push({ x: bx, y: by + h, w, h, iconId: info.id });
        }
      }
    }
  }

  // Classify inline raster icons (outside encounter cards)
  const rasterIcons = [];
  for (const im of rawImages) {
    if (
      im.w >= profile.rasterMinW &&
      im.w <= profile.rasterMaxW &&
      im.h >= profile.rasterMinH &&
      im.h <= profile.rasterMaxH
    ) {
      if (encounterBoxes.some((eb) => insideBox(im.x, im.y, eb, 4))) continue;
      const nearText = textItems.some((t) => Math.abs(im.y + im.h - t.y) < 10 && Math.abs(im.x - t.x) < 260);
      if (!nearText || !im.obj) continue;
      const iconId = classifyRasterIcon(im.obj);
      if (iconId) {
        const area = im.obj.width * im.obj.height;
        if (!savedRasterSizes.has(iconId) || area > savedRasterSizes.get(iconId)) {
          saveObjAsPng(im.obj, path.join(OUT_ASSETS, 'icons', `${iconId}.png`));
          savedRasterSizes.set(iconId, area);
        }
        rasterIcons.push({ x: im.x, y: im.y + im.h, w: im.w, h: im.h, iconId });
      }
    }
  }

  // Merge vertically adjacent rawRects in the same column (for RÊVE/CAUCHEMAR/MENHIR boxes)
  const mergedRects = [];
  for (const r of rawRects.sort((a, b) => a.y1 - b.y1)) {
    const match = mergedRects.find(
      (m) => Math.abs(m.x1 - r.x1) < 15 && Math.abs(m.x2 - r.x2) < 15 && r.y1 <= m.y2 + 6
    );
    if (match) {
      match.x1 = Math.min(match.x1, r.x1);
      match.x2 = Math.max(match.x2, r.x2);
      match.y2 = Math.max(match.y2, r.y2);
    } else {
      mergedRects.push({ ...r });
    }
  }

  return {
    pageNum: p,
    vp,
    tabId,
    tabEntries,
    textItems,
    encounterBoxes,
    mergedRects,
    introBox,
    introBoxes,
    rawImages,
    inlineIcons: [...rasterIcons, ...vectorIcons],
  };
}

// Group textItems + inlineIcons into lines per column
function buildLines(pageInfo, filterFn = () => true) {
  const lines = [];
  const isSingleCol = profile.singleColPages.has(pageInfo.pageNum);
  const colSplitX = profile.id === 'aol' ? (pageInfo.pageNum % 2 === 0 ? 304 : 320) : 310;
  const textTokens = pageInfo.textItems.filter(filterFn).map((t) => ({ ...t, kind: 'text' }));
  for (const tok of textTokens) {
    if (!tok.str) continue;
    const col = isSingleCol ? 0 : tok.x > colSplitX ? 1 : 0;
    let line = lines.find((l) => l.col === col && Math.abs(l.y - tok.y) < 3.5);
    if (!line) {
      line = { col, y: tok.y, tokens: [] };
      lines.push(line);
    }
    line.tokens.push(tok);
  }
  const iconTokens = pageInfo.inlineIcons.filter(filterFn).map((ic) => ({ ...ic, kind: 'icon', str: '', h: 9 }));
  for (const ic of iconTokens) {
    const col = isSingleCol ? 0 : ic.x > colSplitX ? 1 : 0;
    let bestLine = null,
      bestDy = 8;
    for (const l of lines) {
      if (l.col !== col) continue;
      const dy = Math.abs(l.y - ic.y);
      if (dy < bestDy) {
        bestDy = dy;
        bestLine = l;
      }
    }
    if (bestLine) {
      bestLine.tokens.push(ic);
    }
  }
  for (const l of lines) {
    l.tokens.sort((a, b) => a.x - b.x);
    l.x = l.tokens[0]?.x || 0;
    l.maxH = Math.max(
      ...l.tokens.filter((t) => t.kind === 'text' && t.str.trim()).map((t) => t.h),
      0
    );
    l.plainText = l.tokens
      .map((t) => (t.kind === 'text' ? t.str : ` [[icon:${t.iconId}]] `))
      .join('')
      .replace(/\s+/g, ' ')
      .trim();
    l.rawTextNoIcons = l.tokens
      .filter((t) => t.kind === 'text')
      .map((t) => t.str)
      .join('')
      .replace(/\s+/g, ' ')
      .trim();
  }
  lines.sort((a, b) => a.col - b.col || a.y - b.y);
  return lines;
}

// Convert a group of lines into rich text runs (text + icons)
function linesToRuns(lineGroup) {
  const tokens = [];
  for (let li = 0; li < lineGroup.length; li++) {
    const l = lineGroup[li];
    const lineTokens = [];
    for (const tok of l.tokens) {
      if (tok.kind === 'icon') {
        lineTokens.push({ t: 'icon', id: tok.iconId, label: iconsRegistry[tok.iconId]?.label || tok.iconId });
      } else {
        const s = tok.str;
        if (!s) continue;
        if (lineTokens.length === 0 && !s.trim()) continue;
        const isBold = profile.boldFonts.has(tok.font);
        const isItalic = profile.italicFonts.has(tok.font);
        lineTokens.push({ t: 'text', v: s, bold: isBold || undefined, italic: isItalic || undefined });
      }
    }
    while (lineTokens.length > 0 && lineTokens[lineTokens.length - 1].t === 'text' && !lineTokens[lineTokens.length - 1].v.trim()) {
      lineTokens.pop();
    }
    if (tokens.length > 0 && lineTokens.length > 0) {
      const prev = tokens[tokens.length - 1];
      const next = lineTokens[0];
      if (prev.t === 'text' && next.t === 'text') {
        const prevTrim = prev.v.replace(/\s+$/, '');
        const lastSpace = prevTrim.lastIndexOf(' ');
        const lastWord = prevTrim.slice(lastSpace + 1);
        const nextTrim = next.v.replace(/^\s+/, '');
        const firstSpace = nextTrim.search(/[\s.,;:!?»)]/);
        const firstWord = firstSpace === -1 ? nextTrim : nextTrim.slice(0, firstSpace);
        if (shouldJoinHyphen(lastWord, firstWord)) {
          prev.v = prevTrim.slice(0, -1);
          next.v = nextTrim;
        } else if (/[a-zàâäéèêëîïôöùûüçœ]-$/i.test(lastWord) && /^[a-zàâäéèêëîïôöùûüçœ]/i.test(firstWord)) {
          prev.v = prevTrim;
          next.v = nextTrim;
        } else {
          tokens.push({ t: 'text', v: ' ', bold: prev.bold, italic: prev.italic });
        }
      } else {
        tokens.push({ t: 'text', v: ' ' });
      }
    }
    tokens.push(...lineTokens);
  }
  const merged = [];
  for (const r of tokens) {
    if (r.t === 'text') {
      const prev = merged[merged.length - 1];
      if (prev && prev.t === 'text' && !!prev.bold === !!r.bold && !!prev.italic === !!r.italic) {
        prev.v += r.v;
      } else {
        merged.push({ ...r });
      }
    } else {
      merged.push(r);
    }
  }
  for (const r of merged) {
    if (r.t === 'text') r.v = r.v.replace(/ {2,}/g, ' ');
  }
  if (merged[0]?.t === 'text') merged[0].v = merged[0].v.replace(/^\s+/, '');
  const last = merged[merged.length - 1];
  if (last?.t === 'text') last.v = last.v.replace(/\s+$/, '');
  return merged.filter((r) => r.t === 'icon' || r.v.length > 0);
}

// Convert lines into structured blocks (paragraphs, choices, dials, subheadings)
function parseBlocksFromLines(lines, pageInfoMap) {
  const blocks = [];
  let i = 0;

  function isBulletLine(l) {
    const firstNonEmpty = l.tokens.find((t) => t.kind === 'text' && t.str.trim());
    return firstNonEmpty && firstNonEmpty.str.trim() === 'o';
  }

  function stripBulletToken(l) {
    const idx = l.tokens.findIndex((t) => t.kind === 'text' && t.str.trim() === 'o');
    if (idx === -1) return l;
    const copy = { ...l, tokens: l.tokens.slice(idx + 1) };
    while (copy.tokens[0]?.kind === 'text' && !copy.tokens[0].str.trim()) copy.tokens.shift();
    return copy;
  }

  function detectDialAfterLine(l, prevL = null) {
    const txt = l.rawTextNoIcons;
    const combinedTxt = prevL ? `${prevL.rawTextNoIcons} ${txt}` : txt;
    if (
      !/(allez\s+à|livre\s+des\s+secrets)\s*:$/i.test(txt) &&
      !/(allez\s+à|livre\s+des\s+secrets)\s*:$/i.test(combinedTxt)
    ) {
      return null;
    }
    const pi = pageInfoMap.get(l._page);
    if (!pi) return null;
    const col = l.col;
    const isRot180 = Boolean(l._rotateDials);
    const sameColLines = l._allColLines;
    const myIdx = sameColLines.indexOf(l);
    const nextLine = myIdx >= 0 ? sameColLines.slice(myIdx + 1).find((x) => x.rawTextNoIcons.length > 0) : null;
    const yStart = isRot180
      ? Math.max(l._boxRect ? l._boxRect.y1 : 0, nextLine ? nextLine._dmY + 3 : (l._boxRect?.y1 ?? 0))
      : Math.max(l.y + 3, l._yMin ?? 0);
    const yEnd = isRot180
      ? l._dmY - 3
      : Math.min(nextLine ? nextLine.y - 3 : 805, l._yMax ?? 999);

    function findDialBand(targetPi, targetCol, bandYMin, bandYMax) {
      if (!targetPi || bandYMax - bandYMin < 35) return null;
      const xMin = isRot180 && l._boxRect ? l._boxRect.x1 - 4 : targetCol === 0 ? 35 : 285;
      const xMax = isRot180 && l._boxRect ? l._boxRect.x2 + 4 : targetCol === 0 ? 360 : 595;
      const candidates = targetPi.rawImages.filter(
        (im) =>
          im.h >= profile.dialMinH &&
          im.h <= profile.dialMaxH &&
          im.w >= profile.dialMinW &&
          im.w <= profile.dialMaxW &&
          im.x >= xMin &&
          im.x + im.w <= xMax &&
          im.y >= bandYMin - 4 &&
          im.y + im.h <= bandYMax + 4
      );
      if (candidates.length === 0) return null;
      candidates.sort((a, b) => (isRot180 ? b.y - a.y : a.y - b.y) || a.x - b.x);
      const anchorY = candidates[0].y;
      const row = candidates.filter((im) => Math.abs(im.y - anchorY) <= 15);
      let minX = 999,
        minY = 999,
        maxX = -999,
        maxY = -999;
      for (const im of row) {
        minX = Math.min(minX, im.x);
        minY = Math.min(minY, im.y);
        maxX = Math.max(maxX, im.x + im.w);
        maxY = Math.max(maxY, im.y + im.h);
      }
      // Some RD dials are split into a body image (~50-76pt) and an arrow strip so pad toward the arrow side
      if (profile.id === 'rd' && maxY - minY < 80) {
        const padNeed = 88 - (maxY - minY);
        if (isRot180) {
          minY = Math.max(bandYMin, minY - padNeed);
        } else {
          maxY = Math.min(bandYMax, maxY + padNeed);
        }
      }
      return {
        pageNum: targetPi.pageNum,
        vpHeight: targetPi.vp.height,
        minX: Math.max(35, minX - 6),
        minY: Math.max(bandYMin, minY - 4),
        maxX: Math.min(595, maxX + 6),
        maxY: Math.min(bandYMax, maxY + 4),
      };
    }

    let band = findDialBand(pi, col, yStart, yEnd);
    if (!band && !isRot180 && yEnd - yStart < 95 && (l._yMax === undefined || l._yMax > 800)) {
      if (col === 0) {
        band = findDialBand(pi, 1, 25, 165);
      } else {
        band = findDialBand(pageInfoMap.get(l._page + 1), 0, 25, 165);
      }
    }
    if (!band || band.maxY - band.minY < 32 || band.maxX - band.minX < 50) return null;
    const fname = `dial_p${pi.pageNum}_c${col}_${Math.round(isRot180 ? l._dmY : l.y)}${isRot180 ? '_dm' : ''}.png`;
    cropPagePng(
      band.pageNum,
      { x1: band.minX, y1: band.minY, x2: band.maxX, y2: band.maxY },
      band.vpHeight,
      path.join(OUT_ASSETS, 'dials', fname),
      isRot180
    );
    return { type: 'dial', src: `${ASSET_PREFIX}/dials/${fname}`, alt: 'Combinaison de cadrans à déchiffrer' };
  }

  while (i < lines.length) {
    const l = lines[i];

    if (l.maxH >= 15 && l.rawTextNoIcons.length > 2) {
      if (profile.id === 'aol' && l.maxH >= 20) {
        const subLines = [l.rawTextNoIcons];
        while (
          i + 1 < lines.length &&
          lines[i + 1]._page === l._page &&
          lines[i + 1].col === l.col &&
          lines[i + 1].maxH >= 20 &&
          lines[i + 1].rawTextNoIcons.length > 0 &&
          lines[i + 1].y - lines[i].y <= 30
        ) {
          i++;
          subLines.push(lines[i].rawTextNoIcons);
        }
        blocks.push({ type: 'subheading', text: subLines.join(' ').replace(/\s+/g, ' ').trim() });
      } else {
        blocks.push({ type: 'subheading', text: l.rawTextNoIcons });
      }
      i++;
      continue;
    }

    if (isBulletLine(l)) {
      const items = [];
      while (i < lines.length && isBulletLine(lines[i])) {
        const bulletLine = lines[i];
        const bulletX = bulletLine.x;
        const mainLines = [stripBulletToken(bulletLine)];
        i++;
        let dialBlock = detectDialAfterLine(bulletLine);
        const subitems = [];
        while (i < lines.length) {
          const nl = lines[i];
          if (nl.maxH >= 15) break;
          const relX = (ln) =>
            ln._isDanseMacabre ? ln.x : ln.x - (ln.col === 1 ? 314 : 56) - (ln._page % 2 === 1 ? 9 : 0);
          if (isBulletLine(nl)) {
            if (nl._page === bulletLine._page && nl.col === bulletLine.col && nl.x > bulletX + 8) {
              const subLines = [stripBulletToken(nl)];
              i++;
              while (
                i < lines.length &&
                !isBulletLine(lines[i]) &&
                lines[i].maxH < 15 &&
                lines[i].x > nl.x + 5 &&
                lines[i].y - subLines[subLines.length - 1].y < 16
              ) {
                subLines.push(lines[i]);
                i++;
              }
              subitems.push({ runs: linesToRuns(subLines) });
              continue;
            } else {
              break;
            }
          }
          const prevLine = mainLines[mainLines.length - 1];
          const sameCol = nl._page === prevLine._page && nl.col === prevLine.col;
          const isClose = !sameCol ? true : nl.y - prevLine.y < 15.5;
          if (relX(nl) > relX(bulletLine) + 6 && isClose && !dialBlock) {
            mainLines.push(nl);
            const maybeDial = detectDialAfterLine(nl, prevLine);
            if (maybeDial) dialBlock = maybeDial;
            i++;
          } else {
            break;
          }
        }
        const itemObj = { runs: linesToRuns(mainLines) };
        if (subitems.length > 0) itemObj.subitems = subitems;
        if (dialBlock) itemObj.dial = dialBlock;
        items.push(itemObj);
      }
      blocks.push({ type: 'choices', items });
      continue;
    }

    const paraLines = [l];
    let dialBlock = detectDialAfterLine(l);
    i++;
    while (i < lines.length && !dialBlock) {
      const nl = lines[i];
      if (isBulletLine(nl) || nl.maxH >= 15) break;
      const prev = paraLines[paraLines.length - 1];
      const sameCol = nl._page === prev._page && nl.col === prev.col;
      if (sameCol && nl.y - prev.y > 14.2) break;
      if (
        (profile.id === 'aol' || profile.id === 'rd') &&
        /^–\s/.test(nl.rawTextNoIcons) &&
        /[.!?:»)]$/.test(prev.rawTextNoIcons)
      ) {
        break;
      }
      const prevAllItalic = prev.tokens
        .filter((t) => t.kind === 'text')
        .every((t) => profile.italicFonts.has(t.font));
      const nextAllItalic = nl.tokens
        .filter((t) => t.kind === 'text')
        .every((t) => profile.italicFonts.has(t.font));
      if (prevAllItalic !== nextAllItalic && /[.!?»]$/.test(prev.rawTextNoIcons)) break;
      paraLines.push(nl);
      dialBlock = detectDialAfterLine(nl, prev);
      i++;
    }
    const runs = linesToRuns(paraLines);
    if (runs.length > 0) {
      blocks.push({ type: 'paragraph', runs });
    }
    if (dialBlock) {
      blocks.push(dialBlock);
    }
  }
  return blocks;
}

function formatLocationName(rawTitle) {
  return rawTitle
    .toLowerCase()
    .replace(/(^|[\s’-])([a-zà-üœ])/g, (m, p1, p2) => p1 + p2.toUpperCase())
    .replace(/\b(De|Du|Des|La|Le|Les|À|L’|D’|En|Sous|Aux|Au|Et|Sur|Par)\b/g, (m, w, off) =>
      off === 0 ? w : w.toLowerCase()
    );
}

function extractBannerBounds(firstPage, locId, yMin = 0, yMax = 999) {
  if (profile.bannerMode === 'rd') {
    let bMinX = 999,
      bMinY = 999,
      bMaxX = -999,
      bMaxY = -999;
    for (const im of firstPage.rawImages) {
      const isParchmentTile =
        (Math.abs(im.w - 216) < 3 && im.y >= 170) ||
        (Math.abs(im.w - 180) < 3 && im.y >= 170) ||
        im.y + im.h > 425 ||
        im.h > 390;
      const isDialSquare = im.w <= 95 && im.h <= 95 && im.y > 200;
      if (
        !isParchmentTile &&
        !isDialSquare &&
        im.x >= 45 &&
        im.x + im.w <= 327 &&
        im.y >= 38 &&
        im.y + im.h <= 425 &&
        im.w > 25 &&
        im.h > 25
      ) {
        bMinX = Math.min(bMinX, im.x);
        bMinY = Math.min(bMinY, im.y);
        bMaxX = Math.max(bMaxX, im.x + im.w);
        bMaxY = Math.max(bMaxY, im.y + im.h);
      }
    }
    return { bMinX, bMinY, bMaxX, bMaxY };
  }
  if (profile.bannerMode === 'lk') {
    const isTitleFont = (it) =>
      profile.titleFonts ? profile.titleFonts.has(it.font) : !profile.titleFont || it.font === profile.titleFont;

    const titleMaxY = firstPage.textItems
      .filter(
        (it) =>
          isTitleFont(it) &&
          it.h >= 16 &&
          it.x <= 308 &&
          it.y >= yMin &&
          it.y <= Math.min(yMax, yMin + 340) &&
          it.str.trim() !== locId
      )
      .reduce((mx, it) => Math.max(mx, it.y), 0);

    const artYLo = yMin > 0 ? yMin : 38;
    const artYHi = yMin > 0 ? yMin + 30 : 55;
    const artwork = firstPage.rawImages
      .filter(
        (im) =>
          im.x >= 50 &&
          im.x + im.w <= 322 &&
          im.y >= artYLo &&
          im.y <= artYHi &&
          im.y + im.h <= yMax + 2 &&
          im.w >= 230 &&
          im.w <= 260 &&
          im.h >= 100 &&
          im.h <= 600 &&
          im.y + im.h >= titleMaxY + 8
      )
      .sort((a, b) => b.w * b.h - a.w * a.h)[0];

    if (artwork) {
      return {
        bMinX: artwork.x,
        bMinY: artwork.y,
        bMaxX: artwork.x + artwork.w,
        bMaxY: artwork.y + artwork.h,
      };
    }

    let bMinX = 999,
      bMinY = 999,
      bMaxX = -999,
      bMaxY = -999;
    for (const im of firstPage.rawImages) {
      const isDialSquare = im.w <= 95 && im.h <= 95 && im.y > 200;
      const isParchmentTile = Math.abs(im.w - 215.8) < 2 && im.y > 160;
      if (
        !isDialSquare &&
        !isParchmentTile &&
        im.x >= 45 &&
        im.x + im.w <= 322 &&
        im.y >= Math.max(32, yMin) &&
        im.y + im.h <= Math.min(yMax, yMin + 355) &&
        im.w > 25 &&
        im.h > 25 &&
        im.w < 320
      ) {
        bMinX = Math.min(bMinX, im.x);
        bMinY = Math.min(bMinY, im.y);
        bMaxX = Math.max(bMaxX, im.x + im.w);
        bMaxY = Math.max(bMaxY, im.y + im.h);
      }
    }
    return { bMinX, bMinY, bMaxX, bMaxY };
  }

  const maxAllowedX = profile.wideBannerIds.has(locId) ? 580 : 310;
  let bMinX = 999,
    bMinY = 999,
    bMaxX = -999,
    bMaxY = -999;
  for (const im of firstPage.rawImages) {
    if (im.x >= 45 && im.x + im.w <= maxAllowedX && im.y >= 32 && im.y + im.h <= 355 && im.w > 25 && im.h > 25 && im.w < 580) {
      bMinX = Math.min(bMinX, im.x);
      bMinY = Math.min(bMinY, im.y);
      bMaxX = Math.max(bMaxX, im.x + im.w);
      bMaxY = Math.max(bMaxY, im.y + im.h);
    }
  }
  return { bMinX, bMinY, bMaxX, bMaxY };
}

// ==========================================
// MAIN EXTRACTION
// ==========================================
console.log(`[${profile.id}] Analyzing PDF pages ${profile.lieuxStartPage}..${profile.secretsEndPage}...`);
const pageInfos = new Map();
for (let p = profile.lieuxStartPage; p <= profile.secretsEndPage; p++) {
  if (profile.skipPages.has(p)) continue;
  pageInfos.set(p, await analyzePage(p));
}

// 1. Group Lieux (supports multiple locations stacked vertically on a single page)
const lieuxGroups = [];
let currentLieu = null;
for (let p = profile.lieuxStartPage; p <= profile.lieuxEndPage; p++) {
  if (profile.skipPages.has(p)) continue;
  const pi = pageInfos.get(p);
  const tabs = pi.tabEntries;
  if (tabs.length <= 1) {
    const tid = tabs[0]?.id || null;
    if (tid && (!currentLieu || currentLieu.id !== tid)) {
      currentLieu = { id: tid, pages: [p], slices: [{ page: p, yMin: 0, yMax: 999 }] };
      lieuxGroups.push(currentLieu);
    } else if (currentLieu) {
      currentLieu.pages.push(p);
      currentLieu.slices.push({ page: p, yMin: 0, yMax: 999 });
    }
  } else {
    let prevYMin = 0;
    for (let ti = 0; ti < tabs.length; ti++) {
      const t = tabs[ti];
      let sliceYMax = 999;
      if (ti + 1 < tabs.length) {
        const nextT = tabs[ti + 1];
        const nextBanner = pi.rawImages
          .filter(
            (im) =>
              im.x >= 45 &&
              im.x + im.w <= 322 &&
              im.w >= 200 &&
              im.h >= 90 &&
              im.y >= t.y &&
              im.y <= nextT.y
          )
          .sort((a, b) => a.y - b.y)[0];
        sliceYMax = nextBanner ? nextBanner.y - 6 : nextT.y - 55;
      }
      if (!currentLieu || currentLieu.id !== t.id) {
        currentLieu = {
          id: t.id,
          pages: [p],
          slices: [{ page: p, yMin: prevYMin, yMax: sliceYMax }],
        };
        lieuxGroups.push(currentLieu);
      } else {
        currentLieu.pages.push(p);
        currentLieu.slices.push({ page: p, yMin: prevYMin, yMax: sliceYMax });
      }
      prevYMin = sliceYMax;
    }
  }
}

console.log(`[${profile.id}] Found ${lieuxGroups.length} Lieux.`);

const locations = {};
const encountersSaved = new Set();

for (const lg of lieuxGroups) {
  const firstSlice = lg.slices[0];
  const firstPage = pageInfos.get(firstSlice.page);
  const { bMinX, bMinY, bMaxX, bMaxY } = extractBannerBounds(
    firstPage,
    lg.id,
    firstSlice.yMin,
    firstSlice.yMax
  );
  const bannerBox = {
    x1: bMinX - 4,
    y1: bMinY - 4,
    x2: bMaxX + 4,
    y2: bMaxY + (profile.id === 'aol' ? 4 : 12),
  };
  const bannerFile = `${lg.id}.png`;
  cropPagePng(
    firstSlice.page,
    { x1: bMinX, y1: bMinY, x2: bMaxX, y2: bMaxY },
    firstPage.vp.height,
    path.join(OUT_ASSETS, 'locations', bannerFile)
  );

  // Extract title text inside banner
  const titleItems = firstPage.textItems
    .filter((it) => {
      if (!insideBox(it.x, it.y, bannerBox, 5) || it.h < 16 || it.str.trim() === lg.id) return false;
      if (profile.titleFonts) {
        if (!profile.titleFonts.has(it.font)) return false;
      } else if (profile.titleFont && it.font !== profile.titleFont) {
        return false;
      }
      if (!profile.wideBannerIds.has(lg.id) && it.x > 308) return false;
      return true;
    })
    .sort((a, b) => Math.round(a.y / 10) - Math.round(b.y / 10) || a.x - b.x);
  const rawTitle = titleItems
    .map((t) => t.str.trim())
    .join(' ')
    .replace(/\s+/g, ' ')
    .replace(/(^|\s)(?!À\s)([A-ZÀ-Ü])\s+([A-ZÀ-Ü]{2,})/g, '$1$2$3');
  const name = formatLocationName(rawTitle);

  const sliceIntroBox =
    firstPage.introBoxes
      .filter((b) => b.y1 >= firstSlice.yMin && b.y2 <= firstSlice.yMax)
      .sort((a, b) => b.x2 - b.x1 - (a.x2 - a.x1))[0] || firstPage.introBox;

  const specialBoxes = [];
  const mainLines = [];

  for (let si = 0; si < lg.slices.length; si++) {
    const slice = lg.slices[si];
    const p = slice.page;
    const pi = pageInfos.get(p);
    const allLinesRaw = buildLines(pi, (tok) => {
      if (tok.neg) return false;
      if (tok.y < slice.yMin || tok.y > slice.yMax) return false;
      if (si === 0 && insideBox(tok.x, tok.y, bannerBox, 5) && (profile.wideBannerIds.has(lg.id) || tok.x <= 308)) {
        return false;
      }
      if (pi.encounterBoxes.some((eb) => insideBox(tok.x, tok.y, { ...eb, x1: 426 }, 2))) return false;
      if (profile.id === 'avalon' && p === 144 && tok.y > 300) return false;
      if (profile.id === 'aol' && p === 143 && tok.y >= 240 && tok.y <= 425) return false;
      return true;
    });

    const boxRectsForPage = [];
    const specialHdrRe =
      /^(?:RÊVE\s+(?:ET|&)\s+CAUCHEMAR(?:\s+|$)|(?:RÊVE|CAUCHEMAR|ACTIVER\s+UN\s+MENHIR|MENHIR)$)/i;
    const stripInlineCombinedHeader = (line) => {
      const m = line.rawTextNoIcons.match(/^Rêve\s+(?:et|&)\s+Cauchemar\s*/i);
      if (!m) return line;
      let toEat = m[0].replace(/\s+/g, '');
      const newTokens = [];
      for (const tok of line.tokens) {
        if (!toEat || tok.kind !== 'text') {
          newTokens.push(tok);
          continue;
        }
        let rem = tok.str;
        while (rem.length > 0 && toEat.length > 0) {
          if (/^\s/.test(rem)) {
            rem = rem.slice(1);
          } else if (rem[0].toLowerCase() === toEat[0].toLowerCase()) {
            rem = rem.slice(1);
            toEat = toEat.slice(1);
          } else {
            break;
          }
        }
        if (rem.trim()) {
          newTokens.push({ ...tok, str: rem.replace(/^\s+/, '') });
        }
      }
      const plainText = newTokens
        .map((t) => (t.kind === 'text' ? t.str : ` [[icon:${t.iconId}]] `))
        .join('')
        .replace(/\s+/g, ' ')
        .trim();
      const rawTextNoIcons = newTokens
        .filter((t) => t.kind === 'text')
        .map((t) => t.str)
        .join('')
        .replace(/\s+/g, ' ')
        .trim();
      return { ...line, tokens: newTokens, plainText, rawTextNoIcons };
    };

    for (const r of pi.mergedRects) {
      if (r.y2 < slice.yMin || r.y1 > slice.yMax) continue;
      if (
        boxRectsForPage.some(
          (prev) => r.x1 >= prev.x1 - 5 && r.x2 <= prev.x2 + 5 && r.y1 >= prev.y1 - 5 && r.y2 <= prev.y2 + 5
        )
      ) {
        continue;
      }
      const insideLines = allLinesRaw.filter((l) => l.x >= r.x1 - 5 && l.x <= r.x2 + 5 && l.y >= r.y1 && l.y <= r.y2);
      const hasSpecialHeader = insideLines.some((l) => l.y <= r.y2 - 15 && specialHdrRe.test(l.rawTextNoIcons));
      if (hasSpecialHeader) {
        const firstHdr = insideLines.find((l) => l.y <= r.y2 - 15 && specialHdrRe.test(l.rawTextNoIcons));
        const effectiveRect = { ...r, y1: Math.max(r.y1, firstHdr.y - 22) };
        const boxLines = insideLines.filter((l) => l.y >= effectiveRect.y1);
        boxRectsForPage.push(effectiveRect);
        let curType = null,
          curBuf = [];
        for (const il of boxLines) {
          il._page = p;
          il._yMin = slice.yMin;
          il._yMax = slice.yMax;
          il._allColLines = boxLines;
          if (/^RÊVE\s+(?:ET|&)\s+CAUCHEMAR(?:\s+|$)/i.test(il.rawTextNoIcons)) {
            if (curType && curBuf.length > 0) {
              specialBoxes.push({ type: curType, blocks: parseBlocksFromLines(curBuf, pageInfos) });
            }
            curType = 'RÊVE_ET_CAUCHEMAR';
            curBuf = [];
            const stripped = stripInlineCombinedHeader(il);
            if (stripped.rawTextNoIcons.length > 0) curBuf.push(stripped);
          } else if (/^(?:RÊVE|CAUCHEMAR|ACTIVER\s+UN\s+MENHIR|MENHIR)$/i.test(il.rawTextNoIcons)) {
            if (curType && curBuf.length > 0) {
              specialBoxes.push({ type: curType, blocks: parseBlocksFromLines(curBuf, pageInfos) });
            }
            curType = /^ACTIVER\s+UN\s+MENHIR$/i.test(il.rawTextNoIcons)
              ? 'MENHIR'
              : il.rawTextNoIcons.toUpperCase();
            curBuf = [];
          } else if (curType) {
            curBuf.push(il);
          }
        }
        if (curType && curBuf.length > 0) {
          specialBoxes.push({ type: curType, blocks: parseBlocksFromLines(curBuf, pageInfos) });
        }
      }
    }

    // RD upside-down (180°-rotated) "Danse Macabre" boxes
    if (profile.id === 'rd') {
      const dmTokens = pi.textItems.filter(
        (t) => t.neg && t.y >= slice.yMin && t.y <= slice.yMax
      );
      if (dmTokens.length > 0) {
        const dmHdr = dmTokens.find((t) => /^Danse\s+Macabre$/i.test(t.str.trim()));
        const minTokY = Math.min(...dmTokens.map((t) => t.y));
        const maxTokX = Math.max(...dmTokens.map((t) => t.x));
        const dmRect =
          pi.mergedRects
            .filter(
              (r) =>
                r.x1 > 290 &&
                r.y2 > 730 &&
                r.y1 <= minTokY + 12 &&
                r.x2 >= maxTokX - 6
            )
            .sort((a, b) => (b.y2 - b.y1) - (a.y2 - a.y1))[0] || {
            x1: 304,
            y1: Math.max(400, minTokY - 110),
            x2: Math.ceil(maxTokX + 10),
            y2: 757,
          };

        const dmLines = [];
        for (const tok of dmTokens) {
          if (!tok.str) continue;
          if (dmHdr && tok === dmHdr) continue;
          let line = dmLines.find((l) => Math.abs(l.rawY - tok.y) < 3.5);
          if (!line) {
            line = { col: 1, rawY: tok.y, tokens: [] };
            dmLines.push(line);
          }
          line.tokens.push({ ...tok, kind: 'text' });
        }
        dmLines.sort((a, b) => b.rawY - a.rawY);
        for (const l of dmLines) {
          l.tokens.sort((a, b) => b.x - a.x);
          l.x = dmRect.x2 - (l.tokens[0]?.x || dmRect.x2);
          l.y = dmRect.y2 - l.rawY;
          l._dmY = l.rawY;
          l._page = p;
          l._isDanseMacabre = true;
          l._rotateDials = true;
          l._boxRect = dmRect;
          l._yMin = dmRect.y1;
          l._yMax = dmRect.y2;
          l._allColLines = dmLines;
          l.maxH = Math.max(
            ...l.tokens.filter((t) => t.kind === 'text' && t.str.trim()).map((t) => t.h),
            0
          );
          l.plainText = l.tokens
            .map((t) => (t.kind === 'text' ? t.str : ` [[icon:${t.iconId}]] `))
            .join('')
            .replace(/\s+/g, ' ')
            .trim();
          l.rawTextNoIcons = l.tokens
            .filter((t) => t.kind === 'text')
            .map((t) => t.str)
            .join('')
            .replace(/\s+/g, ' ')
            .trim();
        }
        const dmBlocks = parseBlocksFromLines(dmLines, pageInfos);
        if (dmBlocks.length > 0) {
          specialBoxes.push({ type: 'DANSE_MACABRE', blocks: dmBlocks });
        }
      }
    }

    const col0Lines = allLinesRaw.filter(
      (l) => l.col === 0 && !boxRectsForPage.some((r) => l.x >= r.x1 - 5 && l.x <= r.x2 + 5 && l.y >= r.y1 && l.y <= r.y2)
    );
    const col1Lines = allLinesRaw.filter(
      (l) => l.col === 1 && !boxRectsForPage.some((r) => l.x >= r.x1 - 5 && l.x <= r.x2 + 5 && l.y >= r.y1 && l.y <= r.y2)
    );
    for (const cl of col0Lines) {
      cl._page = p;
      cl._yMin = slice.yMin;
      cl._yMax = slice.yMax;
      cl._allColLines = col0Lines;
    }
    for (const cl of col1Lines) {
      cl._page = p;
      cl._yMin = slice.yMin;
      cl._yMax = slice.yMax;
      cl._allColLines = col1Lines;
    }

    if (si === 0 && !profile.wideBannerIds.has(lg.id)) {
      const firstSecInCol1Idx = col1Lines.findIndex(
        (l) => l.maxH >= 16 && /^\d{1,2}$/.test(l.rawTextNoIcons) && l.x > 310 && l.x < 335
      );
      let introEndIdx = firstSecInCol1Idx === -1 ? col1Lines.length : firstSecInCol1Idx;
      if (sliceIntroBox && introEndIdx > 0) {
        const outOfBoxIdx = col1Lines.findIndex((l) => l.y > sliceIntroBox.y2 + 3);
        if (outOfBoxIdx !== -1 && outOfBoxIdx < introEndIdx) {
          introEndIdx = outOfBoxIdx;
        }
      } else if (col0Lines.length > 0 && introEndIdx > 0) {
        for (let k = 0; k < introEndIdx; k++) {
          const cur = col1Lines[k];
          const nxt = k + 1 < introEndIdx ? col1Lines[k + 1] : null;
          const gap = nxt ? nxt.y - cur.y : 0;
          if (
            cur.y >= bannerBox.y2 - 35 &&
            /fin de l’exploration|à l’entrée \d+\.?|effectuez un autre choix|remplacez-la par le lieu/i.test(
              cur.rawTextNoIcons
            ) &&
            nxt &&
            gap > 13.5 &&
            !nxt.rawTextNoIcons.startsWith('o')
          ) {
            introEndIdx = k + 1;
            break;
          }
        }
      }
      const introInCol1 = col1Lines.slice(0, introEndIdx);
      const restInCol1 = col1Lines.slice(introEndIdx);
      mainLines.push(...introInCol1, ...col0Lines, ...restInCol1);
    } else {
      mainLines.push(...col0Lines, ...col1Lines);
    }

    for (let ei = 0; ei < pi.encounterBoxes.length; ei++) {
      const eb = pi.encounterBoxes[ei];
      if (eb.y2 < slice.yMin || eb.y1 > slice.yMax) continue;
      const fname = `enc_p${p}_${ei}.png`;
      if (!encountersSaved.has(fname)) {
        cropPagePng(p, eb, pi.vp.height, path.join(OUT_ASSETS, 'encounters', fname));
        encountersSaved.add(fname);
      }
      pi._encFiles = pi._encFiles || [];
      pi._encFiles.push({ fname, col: 1, y: eb.y1 });
    }
  }

  // Split mainLines into intro + sections
  const introLines = [];
  const sections = {};
  let currentSecId = null;
  let currentSecLines = [];

  function flushSection() {
    if (!currentSecId) return;
    const blocks = parseBlocksFromLines(currentSecLines, pageInfos);
    sections[currentSecId] = { id: currentSecId, blocks, _lines: currentSecLines };
    currentSecLines = [];
  }

  for (const l of mainLines) {
    const isColStart = l.x < 78 || (l.x > 305 && l.x < 335);
    const isSecNum = l.maxH >= 16 && /^\d{1,2}$/.test(l.rawTextNoIcons) && isColStart;
    if (isSecNum) {
      flushSection();
      currentSecId = l.rawTextNoIcons;
    } else if (currentSecId) {
      currentSecLines.push(l);
    } else {
      introLines.push(l);
    }
  }
  flushSection();

  const introBlocks = parseBlocksFromLines(introLines, pageInfos);

  // Special Avalon Page 144 (Lieu 199 TUATHAN) Tables
  if (profile.id === 'avalon' && lg.id === '199' && sections['1']) {
    sections['1'].blocks.push(
      {
        type: 'table',
        title: 'Table 1',
        headers: ['1', '2', '3', '4', '5', '6'],
        rows: [
          { label: '1', cells: ['Entrée 67', 'Entrée 6', 'Entrée 10', 'Entrée 13', 'Entrée 41', 'Entrée 60'] },
          { label: '2', cells: ['Entrée 16', 'Entrée 19', 'Entrée 15', 'Entrée 44', 'Entrée 62', 'Entrée 4'] },
          { label: '3', cells: ['Entrée 55', 'Entrée 65', 'Entrée 25', 'Entrée 25', 'Entrée 47', 'Entrée 11'] },
          { label: '4', cells: ['Entrée 29', 'Entrée 40', 'Entrée 40', 'Entrée 30', 'Entrée 30', 'Entrée 53'] },
        ],
        footerRow: {
          label: '5–6',
          text: 'Résolvez 1 rencontre violette, puis lancez de nouveau les dés. Si vous obtenez ce résultat la seconde fois, gagnez 1 pion Quête à la place.',
        },
      },
      {
        type: 'table',
        title: 'Table 2',
        headers: ['1', '2', '3', '4', '5', '6'],
        rows: [
          { label: '1', cells: ['Entrée 6', 'Entrée 10', 'Entrée 13', 'Entrée 5', 'Entrée 16', 'Entrée 24'] },
          { label: '2', cells: ['Entrée 21', 'Entrée 51', 'Entrée 31', 'Entrée 15', 'Entrée 44', 'Entrée 4'] },
          { label: '3', cells: ['Entrée 20', 'Entrée 65', 'Entrée 25', 'Entrée 3', 'Entrée 11', 'Entrée 40'] },
          { label: '4', cells: ['Entrée 30', 'Entrée 30', 'Entrée 56', 'Entrée 45', 'Entrée 27', 'Entrée 59'] },
        ],
        footerRow: {
          label: '5–6',
          text: 'Piochez 2 rencontres violettes et résolvez celle dotée de la valeur la plus élevée, puis lancez de nouveau les dés. Si vous obtenez ce résultat la seconde fois, gagnez 1 pion Quête à la place.',
        },
      }
    );
  }

  // Special AoL Page 143 (Lieu 398 TUATHAN RESPLENDISSANTE) Interactive Table
  if (profile.id === 'aol' && lg.id === '398' && sections['1']) {
    sections['1'].blocks.push({
      type: 'table',
      title: 'Table d’exploration',
      headers: ['1-2', '3', '4', '5-6'],
      rows: [
        { label: '1', cells: ['Entrée 31', 'Entrée 4', 'Entrée 26', 'Entrée 40'] },
        { label: '2', cells: ['Entrée 6', 'Entrée 8', 'Entrée 27', 'Entrée 4'] },
        { label: '3', cells: ['Entrée 2', 'Entrée 15', 'Entrée 28', 'Entrée 15'] },
        { label: '4', cells: ['Entrée 20', 'Entrée 22', 'Entrée 2', 'Entrée 41'] },
        { label: '5-6', cells: ['Entrée 37', 'Entrée 26', 'Entrée 14', 'Entrée 33'] },
      ],
    });
  }

  // Attach encounters in Lieu by closest col 1 section above ef.y
  for (const p of lg.pages) {
    const pi = pageInfos.get(p);
    if (!pi._encFiles) continue;
    for (const ef of pi._encFiles) {
      let bestSec = null,
        bestMaxY = -1;
      for (const sec of Object.values(sections)) {
        const ys = sec._lines.filter((l) => l._page === p && l.col === 1 && l.y < ef.y).map((l) => l.y);
        if (ys.length > 0) {
          const my = Math.max(...ys);
          if (my > bestMaxY) {
            bestMaxY = my;
            bestSec = sec;
          }
        }
      }
      if (bestSec) {
        bestSec.blocks.push({ type: 'encounter', src: `${ASSET_PREFIX}/encounters/${ef.fname}` });
        ef._attached = true;
      }
    }
  }
  for (const sec of Object.values(sections)) delete sec._lines;

  locations[lg.id] = {
    id: lg.id,
    name: name || `Lieu ${lg.id}`,
    pageStart: lg.pages[0],
    pageEnd: lg.pages[lg.pages.length - 1],
    bannerSrc: `${ASSET_PREFIX}/locations/${bannerFile}`,
    intro: introBlocks,
    sections,
    specialBoxes,
  };
}

// 2. Parse Secrets
const secretLines = [];
for (let p = profile.secretsStartPage; p <= profile.secretsEndPage; p++) {
  if (profile.skipPages.has(p)) continue;
  const pi = pageInfos.get(p);
  const allLinesRaw = buildLines(pi, (tok) => {
    if (pi.encounterBoxes.some((eb) => insideBox(tok.x, tok.y, { ...eb, x1: 426 }, 2))) return false;
    if (profile.id === 'lk' && p === 179 && tok.y >= 320 && tok.y <= 505) return false;
    if (profile.id === 'rd' && p === 90 && tok.x < 305 && tok.y >= 145 && tok.y <= 505) return false;
    if (profile.id === 'rd' && p === 103 && tok.x < 305 && tok.y >= 588 && tok.y <= 745) return false;
    return true;
  });
  const colsToScan = profile.singleColPages.has(p) ? [0] : [0, 1];
  for (const col of colsToScan) {
    const colLines = allLinesRaw.filter((l) => l.col === col);
    for (const cl of colLines) {
      cl._page = p;
      cl._allColLines = colLines;
      secretLines.push(cl);
    }
  }
  for (let ei = 0; ei < pi.encounterBoxes.length; ei++) {
    const eb = pi.encounterBoxes[ei];
    const fname = `enc_p${p}_${ei}.png`;
    if (!encountersSaved.has(fname)) {
      cropPagePng(p, eb, pi.vp.height, path.join(OUT_ASSETS, 'encounters', fname));
      encountersSaved.add(fname);
    }
    pi._encFiles = pi._encFiles || [];
    pi._encFiles.push({ fname, col: 1, y: eb.y1 });
  }
}

const secrets = {};
let curSec = null;
let curSecLines = [];

function flushSecret() {
  if (!curSec) return;
  const blocks = parseBlocksFromLines(curSecLines, pageInfos);
  secrets[curSec.id] = {
    id: curSec.id,
    page: curSec.page,
    col: curSec.col,
    y: curSec.y,
    blocks,
    _lines: curSecLines,
  };
  curSecLines = [];
}

for (const l of secretLines) {
  const isColStart =
    l.x < 78 ||
    (l.x > 305 && l.x < 335) ||
    (profile.singleColPages.has(l._page) && l.rawTextNoIcons === profile.finalEntryId);
  const isSecretNum = l.maxH >= 16 && /^\d{1,3}$/.test(l.rawTextNoIcons) && isColStart;
  if (isSecretNum) {
    flushSecret();
    curSec = { id: l.rawTextNoIcons, page: l._page, col: l.col, y: l.y };
  } else if (curSec) {
    curSecLines.push(l);
  }
}
flushSecret();

// Special LK Page 179 (Secret 671) Table — placed before Secret 671's encounter card
if (profile.id === 'lk' && secrets['671']) {
  secrets['671'].blocks.push({
    type: 'table',
    title: 'Bonus de caractéristiques',
    rowHeaderLabel: 'Niveau de Caractéristique',
    interactive: false,
    headers: ['Empathie', 'Prudence', 'Spiritualité'],
    rows: [
      {
        label: '3',
        cells: [
          [
            { t: 'icon', id: 'combat', label: 'Symbole Combat' },
            { t: 'text', v: ' Annulez 1 ', bold: true },
            { t: 'icon', id: 'degats', label: 'Dégât' },
          ],
          'Piochez 1 carte supplémentaire lors de la phase de Fin de Tour.',
          'Au début de la rencontre, gagnez 8 Mag.',
        ],
      },
      {
        label: '4',
        cells: [
          [
            { t: 'icon', id: 'combat', label: 'Symbole Combat' },
            { t: 'text', v: ' Considérez les ', bold: true },
            { t: 'icon', id: 'degats_rouge', label: 'Dégât rouge' },
            { t: 'text', v: ' comme des ', bold: true },
            { t: 'icon', id: 'degats', label: 'Dégât' },
            { t: 'text', v: '.', bold: true },
          ],
          'Vous n’avez pas à défausser de cartes lors de la phase de Fin de Tour.',
          [
            { t: 'text', v: 'Quand vous jouez une carte, gagnez ', bold: true },
            { t: 'icon', id: 'marqueur', label: 'Marqueur de combat' },
          ],
        ],
      },
      {
        label: '5',
        cells: [
          'Jouer la première carte lors de l’activation de chaque personnage ne fait pas avancer le cadran de Quête.',
          'Tous les membres du groupe ignorent les pions Quête sur la rencontre.',
          'Tous les membres du groupe peuvent relier les clés magiques sans payer de Mag.',
        ],
      },
    ],
  });
}

// Special RD Visual Dial Puzzles (Secret 117 on p90 & Secret 513 on p103)
if (profile.id === 'rd' && secrets['117']) {
  const fname = 'dial_rd_secret_117.png';
  cropPagePng(90, { x1: 48, y1: 148, x2: 310, y2: 500 }, pageInfos.get(90).vp.height, path.join(OUT_ASSETS, 'dials', fname));
  const dialBlock = {
    type: 'dial',
    src: `${ASSET_PREFIX}/dials/${fname}`,
    alt: 'Indices du prisme et combinaison de cadrans (Secret 117)',
  };
  const choiceIdx = secrets['117'].blocks.findIndex(
    (b) => b.type === 'paragraph' && /Choisissez une option/i.test(b.runs.map((r) => (r.t === 'text' ? r.v : '')).join(''))
  );
  if (choiceIdx >= 0) secrets['117'].blocks.splice(choiceIdx, 0, dialBlock);
  else secrets['117'].blocks.push(dialBlock);
}
if (profile.id === 'rd' && secrets['513']) {
  const fname = 'dial_rd_secret_513.png';
  cropPagePng(103, { x1: 52, y1: 585, x2: 318, y2: 742 }, pageInfos.get(103).vp.height, path.join(OUT_ASSETS, 'dials', fname));
  const dialBlock = {
    type: 'dial',
    src: `${ASSET_PREFIX}/dials/${fname}`,
    alt: 'Entailles chiffrées et combinaison de cadrans (Secret 513)',
  };
  const choiceIdx = secrets['513'].blocks.findIndex(
    (b) => b.type === 'paragraph' && /Choisissez une option/i.test(b.runs.map((r) => (r.t === 'text' ? r.v : '')).join(''))
  );
  if (choiceIdx >= 0) secrets['513'].blocks.splice(choiceIdx, 0, dialBlock);
  else secrets['513'].blocks.push(dialBlock);
}

// Attach encounter cards in Secrets by closest col 1 secret directly above ef.y (or fallback to any-col secret above ef.y)
for (let p = profile.secretsStartPage; p <= profile.secretsEndPage; p++) {
  if (profile.skipPages.has(p)) continue;
  const pi = pageInfos.get(p);
  if (!pi._encFiles) continue;
  for (const ef of pi._encFiles) {
    let bestSec = null,
      bestMaxY = -1;
    for (const sec of Object.values(secrets)) {
      const ys = sec._lines.filter((l) => l._page === p && l.col === 1 && l.y < ef.y).map((l) => l.y);
      if (sec.page === p && sec.col === 1 && sec.y < ef.y) ys.push(sec.y);
      if (ys.length > 0) {
        const my = Math.max(...ys);
        if (my > bestMaxY) {
          bestMaxY = my;
          bestSec = sec;
        }
      }
    }
    if (!bestSec) {
      for (const sec of Object.values(secrets)) {
        const ys = sec._lines.filter((l) => l._page === p && l.y < ef.y).map((l) => l.y);
        if (sec.page === p && sec.y < ef.y) ys.push(sec.y);
        if (ys.length > 0) {
          const my = Math.max(...ys);
          if (my > bestMaxY) {
            bestMaxY = my;
            bestSec = sec;
          }
        }
      }
    }
    if (bestSec) {
      bestSec.blocks.push({ type: 'encounter', src: `${ASSET_PREFIX}/encounters/${ef.fname}` });
      ef._attached = true;
    }
  }
}
for (const sec of Object.values(secrets)) {
  delete sec._lines;
  delete sec.col;
  delete sec.y;
}

for (const [p, pi] of pageInfos.entries()) {
  if (pi._encFiles) {
    for (const ef of pi._encFiles) {
      if (!ef._attached) {
        console.warn(`Unattached encounter on page ${p}: ${ef.fname}`);
      }
    }
  }
}

// 3. Extract Official Statuses & Max Parts from parsed blocks
const statusMap = new Map();
function cleanExtractedStatusName(raw) {
  return raw
    .replace(/\s+/g, ' ')
    .replace(/([a-zàâäéèêëîïôöùûüçœ])-\s+([a-zàâäéèêëîïôöùûüçœ])/gi, '$1$2')
    .replace(/[\s.,;:!?]+$/g, '')
    .trim();
}
function statusNormKey(name) {
  return name.replace(/[’']/g, '’').toLowerCase();
}
function pickBetterStatusTitle(a, b) {
  const score = (s) => (s.match(/(?:^|\s)[A-ZÀÂÄÉÈÊËÎÏÔÖÙÛÜÇŒ]/g) || []).length;
  return score(b) > score(a) ? b : a;
}
function recordStatus(rawName, partNum) {
  const name = cleanExtractedStatusName(rawName);
  if (!name || name.length > 50) return;
  const key = statusNormKey(name);
  const existing = statusMap.get(key);
  if (!existing) {
    statusMap.set(key, { name, parts: partNum });
  } else {
    existing.name = pickBetterStatusTitle(existing.name, name);
    existing.parts = Math.max(existing.parts, partNum);
  }
}
function scanBlocksForStatuses(blocks) {
  for (const b of blocks) {
    const runLists = b.runs
      ? [b.runs]
      : b.items
        ? b.items.flatMap((it) => [it.runs, ...(it.subitems || []).map((s) => s.runs)])
        : [];
    for (const runs of runLists) {
      const txt = runs
        .filter((r) => r.t === 'text')
        .map((r) => r.v)
        .join('');
      for (const m of txt.matchAll(/(?:(\d+)\s*(?:re|e)\s+partie\s+du\s+)?statut\s*«\s*([^»]+)\s*»/gi)) {
        recordStatus(m[2], m[1] ? Number(m[1]) : 1);
      }
      for (const m of txt.matchAll(/(\d+)\s+parties(?:\s+différentes)?\s+du\s+statut\s*«\s*([^»]+)\s*»/gi)) {
        recordStatus(m[2], Number(m[1]));
      }
      const WORD_NUMS = { deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10 };
      for (const m of txt.matchAll(/\b(deux|trois|quatre|cinq|six|sept|huit|neuf|dix)\s+parties(?:\s+différentes)?\s+du\s+statut\s*«\s*([^»]+)\s*»/gi)) {
        recordStatus(m[2], WORD_NUMS[m[1].toLowerCase()] || 1);
      }
    }
  }
}

for (const loc of Object.values(locations)) {
  scanBlocksForStatuses(loc.intro);
  for (const sec of Object.values(loc.sections)) scanBlocksForStatuses(sec.blocks);
  for (const sb of loc.specialBoxes) scanBlocksForStatuses(sb.blocks);
}
for (const sec of Object.values(secrets)) {
  scanBlocksForStatuses(sec.blocks);
}

const statuses = [...statusMap.values()].sort((a, b) => a.name.localeCompare(b.name, 'fr'));

const outputObj = {
  icons: iconsRegistry,
  statuses,
  locations,
  secrets,
};

const jsContent = `// Auto-generated from Tainted Grail FR Exploration Journal PDF (${profile.label}) by scripts/extract_journal.mjs\nexport const ${profile.exportName} = ${JSON.stringify(outputObj, null, 2)};\n`;
fs.writeFileSync(OUT_DATA, jsContent);

console.log(`Done [${profile.id}]!`);
console.log(`- Locations: ${Object.keys(locations).length}`);
console.log(`- Secrets: ${Object.keys(secrets).length}`);
console.log(`- Statuses: ${statuses.length}`);
console.log(`- Icons: ${Object.keys(iconsRegistry).length}`);
console.log(`- Encounters saved: ${encountersSaved.size}`);
console.log(`- Dials saved: ${fs.readdirSync(path.join(OUT_ASSETS, 'dials')).length}`);
console.log(`- Output file: ${OUT_DATA} (${(fs.statSync(OUT_DATA).size / 1024 / 1024).toFixed(2)} MB)`);
