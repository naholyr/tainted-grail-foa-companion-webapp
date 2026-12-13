import * as pdfjsLib from '../.tmp/extractor/node_modules/pdfjs-dist/legacy/build/pdf.mjs';
import { PNG } from '../.tmp/extractor/node_modules/pngjs/lib/png.js';
import fs from 'fs';
import path from 'path';

const REPO_PDF_PATH = 'exploration-journal/FR_TG_CB_Journal_210x280mm_bleed5mm [200 pages]_lowres.pdf';
const PDF_PATH = fs.existsSync(REPO_PDF_PATH) ? REPO_PDF_PATH : '.tmp/journal.pdf';
const RENDER_DIR = '.tmp/render_150';
const OUT_ASSETS = 'public/journal-assets';
const OUT_DATA = 'src/data/journalData.js';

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
    m1[0]*m2[0] + m1[2]*m2[1],
    m1[1]*m2[0] + m1[3]*m2[1],
    m1[0]*m2[2] + m1[2]*m2[3],
    m1[1]*m2[2] + m1[3]*m2[3],
    m1[0]*m2[4] + m1[2]*m2[5] + m1[4],
    m1[1]*m2[4] + m1[3]*m2[5] + m1[5],
  ];
}

function normalizeChars(s) {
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

function classifyRasterIcon(obj) {
  const s = getRgbSig(obj);
  if (!s) return null;
  // White/blank paper artifact
  if (s.r > 220 && s.g > 220 && s.b > 220) return null;
  // Pure dark square artifact
  if (s.r < 35 && s.g < 35 && s.b < 35) return null;
  // Red heart (sante) vs solid red cube (marqueur)
  if (s.r > s.g + 40 && s.r > s.b + 40) {
    // Check center pixel for dark heart vs red cube
    const step = obj.kind === 2 ? 3 : 4;
    const cx = Math.floor(obj.width / 2), cy = Math.floor(obj.height / 2);
    const idx = (cy * obj.width + cx) * step;
    const cr = obj.data[idx], cg = obj.data[idx + 1], cb = obj.data[idx + 2];
    if (cr < 80 && cg < 80 && cb < 80) return 'sante';
    if (cr > 140 && cg < 80) return 'marqueur';
    return 'sante';
  }
  // Green energy
  if (s.g > s.r + 15 && s.g > s.b + 10) return 'energie';
  // Purple/dark terror (has purple edges, dark center)
  if (s.b >= s.g && s.r >= s.g && s.b > 60) return 'terreur';
  return null;
}

function saveObjAsPng(obj, outPath) {
  const { width, height, data: buf, kind } = obj;
  const step = kind === 2 ? 3 : 4;
  const png = new PNG({ width, height });
  for (let i = 0; i < width * height; i++) {
    png.data[i*4] = buf[i*step];
    png.data[i*4+1] = buf[i*step+1];
    png.data[i*4+2] = buf[i*step+2];
    png.data[i*4+3] = step === 4 ? buf[i*step+3] : 255;
  }
  fs.writeFileSync(outPath, PNG.sync.write(png));
}

const pagePngCache = new Map();
function getPagePng(p) {
  if (!pagePngCache.has(p)) {
    const file = path.join(RENDER_DIR, `p${String(p).padStart(3, '0')}.png`);
    const png = PNG.sync.read(fs.readFileSync(file));
    // keep cache bounded
    if (pagePngCache.size > 8) {
      const firstKey = pagePngCache.keys().next().value;
      pagePngCache.delete(firstKey);
    }
    pagePngCache.set(p, png);
  }
  return pagePngCache.get(p);
}

function cropPagePng(p, pdfBox, vpHeight, outPath) {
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
      const di = (y * w + x) * 4;
      out.data[di] = src.data[si];
      out.data[di+1] = src.data[si+1];
      out.data[di+2] = src.data[si+2];
      out.data[di+3] = 255;
    }
  }
  fs.writeFileSync(outPath, PNG.sync.write(out));
}

// Known vector icon classification by path length / first point
const iconsRegistry = {
  sante: { kind: 'img', src: '/journal-assets/icons/sante.png', label: 'Santé' },
  energie: { kind: 'img', src: '/journal-assets/icons/energie.png', label: 'Énergie' },
  terreur: { kind: 'img', src: '/journal-assets/icons/terreur.png', label: 'Terreur' },
  marqueur: { kind: 'img', src: '/journal-assets/icons/marqueur.png', label: 'Marqueur de combat' },
};
const savedRasterIcons = new Set();
const vectorKeyToId = new Map();

function classifyVectorSignature(paths, w, h) {
  const maxLen = Math.max(...paths.map(p => p.d.length));
  const sig = paths.map(p => p.d.slice(0, 18)).join('|');
  // Check known shapes from inspection
  if (maxLen > 7500 && maxLen < 8600) return { id: 'empathie', label: 'Empathie / Charisme' };
  if (maxLen > 8700 && maxLen < 9600) return { id: 'prudence', label: 'Prudence' };
  if (maxLen > 6400 && maxLen < 7200) return { id: 'agression', label: 'Agression' };
  if (maxLen > 3200 && maxLen < 4200) return { id: 'courage', label: 'Courage' };
  if (maxLen > 10500 && maxLen < 12000) return { id: 'journal', label: 'Journal d’exploration' };
  if (w >= 11 && w <= 15 && h >= 8 && h <= 12 && maxLen < 3200) return { id: 'pratique', label: 'Pratique' };
  // Fallback stable hash
  const key = `${Math.round(w)}x${Math.round(h)}_${Math.round(maxLen/100)}`;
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

// Helper to parse one PDF page into structured primitives
async function analyzePage(p) {
  const page = await doc.getPage(p);
  const vp = page.getViewport({ scale: 1 });
  const content = await page.getTextContent();
  const ops = await page.getOperatorList();

  // 1. Find Location Tab ID (x < 40 or x > 585)
  let tabId = null;
  for (const it of content.items) {
    const x = Math.round(it.transform[4]);
    const y = Math.round(vp.height - it.transform[5]);
    const h = Math.round(it.height);
    if ((x < 42 || x > 582) && y > 35 && y < 130 && h >= 15 && /^\d{3}$/.test(it.str.trim())) {
      tabId = it.str.trim();
    }
  }

  // 2. Collect operators: encounter cards, rounded boxes (for RÊVE/CAUCHEMAR/MENHIR), raster images, vector paths
  let ctm = [1,0,0,1,0,0];
  const stack = [];
  let fillColor = '#2c2e35';

  const encounterBoxes = [];
  const rawRects = [];
  const rawImages = [];
  const vectorIcons = [];
  let introBox = null;

  // Precollect text baselines to validate inline icons & deduplicate overprinted text items
  const seenText = new Set();
  const textItems = [];
  for (const it of content.items) {
    if (!it.str || it.str.length === 0) continue;
    const x = it.transform[4];
    const y = vp.height - it.transform[5];
    if (x < 42 || x > 582) continue;
    const str = normalizeChars(it.str);
    const dedupKey = `${Math.round(x)}_${Math.round(y)}_${str}`;
    if (seenText.has(dedupKey)) continue;
    seenText.add(dedupKey);
    textItems.push({ x, y, w: it.width, h: it.height, font: it.fontName, str });
  }

  for (let i = 0; i < ops.fnArray.length; i++) {
    const fn = ops.fnArray[i];
    const args = ops.argsArray[i];
    if (fn === pdfjsLib.OPS.save) stack.push([...ctm]);
    else if (fn === pdfjsLib.OPS.restore) ctm = stack.pop() || [1,0,0,1,0,0];
    else if (fn === pdfjsLib.OPS.transform) ctm = mulMat(ctm, args);
    else if (fn === pdfjsLib.OPS.setFillRGBColor) {
      if (typeof args[0] === 'string') fillColor = args[0];
    }
    else if (fn === pdfjsLib.OPS.paintImageXObject) {
      const name = args[0];
      const pts = [[0,0],[1,0],[0,1],[1,1]].map(([u,v]) => [
        ctm[0]*u + ctm[2]*v + ctm[4],
        vp.height - (ctm[1]*u + ctm[3]*v + ctm[5])
      ]);
      const xs = pts.map(p => p[0]);
      const ys = pts.map(p => p[1]);
      const x = Math.min(...xs);
      const y = Math.min(...ys);
      const w = Math.max(...xs) - x;
      const h = Math.max(...ys) - y;
      if (w > 580 && h > 780) continue; // full page bg
      // Encounter right-bar marker
      if (x >= 578 && x <= 590 && w >= 16 && w <= 26 && h >= 240 && h <= 260) {
        encounterBoxes.push({ x1: 418, y1: Math.max(20, y - 12), x2: 608, y2: Math.min(805, y + 265), p });
      }
      let obj = null;
      try { obj = page.objs.get(name); } catch {}
      rawImages.push({ name, x, y, w, h, obj });
    }
    else if (fn === pdfjsLib.OPS.constructPath && args[2]) {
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
      if (bMinY >= 30 && bMinY <= 60 && pw >= 480 && ph >= 50 && ph <= 600) {
        if (!introBox || (bMaxX - bMinX) > (introBox.x2 - introBox.x1)) {
          introBox = { x1: bMinX, y1: bMinY, x2: bMaxX, y2: bMaxY };
        }
      }
      if (pw >= 235 && pw <= 270 && ph >= 70 && ph <= 720 && bx1 > 40 && bx2 < 590) {
        rawRects.push({ x1: bMinX, y1: bMinY, x2: bMaxX, y2: bMaxY });
      }
    }
    else if (fn === pdfjsLib.OPS.clip && i + 1 < ops.fnArray.length && ops.fnArray[i+1] === pdfjsLib.OPS.constructPath) {
      const mm = ops.argsArray[i+1][2];
      if (!mm) continue;
      const w = (mm[2] - mm[0]) * Math.hypot(ctm[0], ctm[1]);
      const h = (mm[3] - mm[1]) * Math.hypot(ctm[2], ctm[3]);
      if (w >= 8 && w <= 22 && h >= 8 && h <= 22) {
        const bx = mm[0] * ctm[0] + ctm[4];
        const by = vp.height - (mm[3] * ctm[3] + ctm[5]);
        const nearText = textItems.some(t => Math.abs((by + h) - t.y) < 10 && Math.abs(bx - t.x) < 260);
        if (!nearText) continue;
        let depth = 1;
        let subCtm = [...ctm];
        const subStack = [];
        let subFill = fillColor;
        const paths = [];
        for (let j = i + 2; j < ops.fnArray.length && depth > 0; j++) {
          const sfn = ops.fnArray[j];
          const sarg = ops.argsArray[j];
          if (sfn === pdfjsLib.OPS.save) { depth++; subStack.push([...subCtm]); }
          else if (sfn === pdfjsLib.OPS.restore) { depth--; subCtm = subStack.pop() || [...ctm]; }
          else if (sfn === pdfjsLib.OPS.transform) { subCtm = mulMat(subCtm, sarg); }
          else if (sfn === pdfjsLib.OPS.setFillRGBColor && typeof sarg[0] === 'string') { subFill = sarg[0]; }
          else if (sfn === pdfjsLib.OPS.constructPath && sarg[1]?.[0]) {
            const pmm = sarg[2];
            if (pmm && (pmm[2] - pmm[0]) < 0.2 && (pmm[3] - pmm[1]) < 0.2) continue; // ignore 0x0 dot
            if (subFill.toLowerCase() === '#fff4e6') continue; // ignore paper bg
            const relTx = subCtm[4] - (mm[0] * ctm[0] + ctm[4]);
            const relTy = subCtm[5] - (mm[3] * ctm[3] + ctm[5]);
            const d = pathToSvgD(sarg[1][0], relTx, relTy, subCtm[0], subCtm[3]);
            if (d.length > 20) paths.push({ d, fill: subFill });
          }
        }
        if (paths.length > 0) {
          const info = classifyVectorSignature(paths, w, h);
          if (!iconsRegistry[info.id]) {
            iconsRegistry[info.id] = {
              kind: 'svg',
              viewBox: `0 0 ${w.toFixed(1)} ${h.toFixed(1)}`,
              paths: paths.map(p => ({ d: p.d })),
              label: info.label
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
    if (im.w >= 11 && im.w <= 18 && im.h >= 11 && im.h <= 18) {
      if (encounterBoxes.some(eb => insideBox(im.x, im.y, eb, 4))) continue;
      const nearText = textItems.some(t => Math.abs((im.y + im.h) - t.y) < 10 && Math.abs(im.x - t.x) < 260);
      if (!nearText || !im.obj) continue;
      const iconId = classifyRasterIcon(im.obj);
      if (iconId) {
        if (!savedRasterIcons.has(iconId)) {
          saveObjAsPng(im.obj, path.join(OUT_ASSETS, 'icons', `${iconId}.png`));
          savedRasterIcons.add(iconId);
        }
        rasterIcons.push({ x: im.x, y: im.y + im.h, w: im.w, h: im.h, iconId });
      }
    }
  }

  // Merge vertically adjacent rawRects in the same column (for RÊVE/CAUCHEMAR/MENHIR boxes)
  const mergedRects = [];
  for (const r of rawRects.sort((a,b) => a.y1 - b.y1)) {
    const match = mergedRects.find(m => Math.abs(m.x1 - r.x1) < 15 && Math.abs(m.x2 - r.x2) < 15 && r.y1 <= m.y2 + 6);
    if (match) {
      match.x1 = Math.min(match.x1, r.x1);
      match.x2 = Math.max(match.x2, r.x2);
      match.y2 = Math.max(match.y2, r.y2);
    } else {
      mergedRects.push({ ...r });
    }
  }

  return { pageNum: p, vp, tabId, textItems, encounterBoxes, mergedRects, introBox, rawImages, inlineIcons: [...rasterIcons, ...vectorIcons] };
}

// Group textItems + inlineIcons into lines per column
function buildLines(pageInfo, filterFn = () => true) {
  const lines = [];
  const textTokens = pageInfo.textItems.filter(filterFn).map(t => ({ ...t, kind: 'text' }));
  for (const tok of textTokens) {
    if (!tok.str) continue;
    const col = pageInfo.pageNum === 195 ? 0 : (tok.x > 310 ? 1 : 0);
    let line = lines.find(l => l.col === col && Math.abs(l.y - tok.y) < 3.5);
    if (!line) {
      line = { col, y: tok.y, tokens: [] };
      lines.push(line);
    }
    line.tokens.push(tok);
  }
  // Attach inline icons to closest text line in same col (within 8pt vertically)
  const iconTokens = pageInfo.inlineIcons.filter(filterFn).map(ic => ({ ...ic, kind: 'icon', str: '', h: 9 }));
  for (const ic of iconTokens) {
    const col = pageInfo.pageNum === 195 ? 0 : (ic.x > 310 ? 1 : 0);
    let bestLine = null, bestDy = 8;
    for (const l of lines) {
      if (l.col !== col) continue;
      const dy = Math.abs(l.y - ic.y);
      if (dy < bestDy) { bestDy = dy; bestLine = l; }
    }
    if (bestLine) {
      bestLine.tokens.push(ic);
    }
  }
  for (const l of lines) {
    l.tokens.sort((a, b) => a.x - b.x);
    l.x = l.tokens[0]?.x || 0;
    l.maxH = Math.max(...l.tokens.filter(t => t.kind === 'text' && t.str.trim()).map(t => t.h), 0);
    l.plainText = l.tokens.map(t => t.kind === 'text' ? t.str : ` [[icon:${t.iconId}]] `).join('').replace(/\s+/g, ' ').trim();
    l.rawTextNoIcons = l.tokens.filter(t => t.kind === 'text').map(t => t.str).join('').replace(/\s+/g, ' ').trim();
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
        let s = tok.str;
        if (!s) continue;
        if (lineTokens.length === 0 && !s.trim()) continue;
        const isBold = tok.font === 'g_d0_f4' || tok.font === 'g_d0_f6' || tok.font === 'g_d0_f12';
        const isItalic = tok.font === 'g_d0_f2' || tok.font === 'g_d0_f6' || tok.font === 'g_d0_f8' || tok.font === 'g_d0_f15';
        lineTokens.push({ t: 'text', v: s, bold: isBold || undefined, italic: isItalic || undefined });
      }
    }
    while (lineTokens.length > 0 && lineTokens[lineTokens.length - 1].t === 'text' && !lineTokens[lineTokens.length - 1].v.trim()) {
      lineTokens.pop();
    }
    // Check hyphen join between end of previous line and start of this line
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
          prev.v = prevTrim.slice(0, -1); // strip trailing '-'
          next.v = nextTrim; // join without space!
        } else if (/[a-zàâäéèêëîïôöùûüçœ]-$/i.test(lastWord) && /^[a-zàâäéèêëîïôöùûüçœ]/i.test(firstWord)) {
          prev.v = prevTrim; // keep real hyphen without trailing space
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
  // Merge adjacent text runs with identical bold/italic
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
  // Clean leading/trailing spaces & collapse double spaces
  for (const r of merged) {
    if (r.t === 'text') r.v = r.v.replace(/ {2,}/g, ' ');
  }
  if (merged[0]?.t === 'text') merged[0].v = merged[0].v.replace(/^\s+/, '');
  const last = merged[merged.length - 1];
  if (last?.t === 'text') last.v = last.v.replace(/\s+$/, '');
  return merged.filter(r => r.t === 'icon' || r.v.length > 0);
}

// Convert lines into structured blocks (paragraphs, choices, dials, subheadings)
function parseBlocksFromLines(lines, pageInfoMap, contextMeta) {
  const blocks = [];
  let i = 0;
  const colStarts = [56, 65, 314, 323];

  function isBulletLine(l) {
    const firstNonEmpty = l.tokens.find(t => t.kind === 'text' && t.str.trim());
    return firstNonEmpty && firstNonEmpty.str.trim() === 'o';
  }

  function stripBulletToken(l) {
    const idx = l.tokens.findIndex(t => t.kind === 'text' && t.str.trim() === 'o');
    if (idx === -1) return l;
    const copy = { ...l, tokens: l.tokens.slice(idx + 1) };
    // strip leading space token
    while (copy.tokens[0]?.kind === 'text' && !copy.tokens[0].str.trim()) copy.tokens.shift();
    return copy;
  }

  function detectDialAfterLine(l, prevL = null) {
    const txt = l.rawTextNoIcons;
    const combinedTxt = prevL ? `${prevL.rawTextNoIcons} ${txt}` : txt;
    if (!/(allez\s+à|livre\s+des\s+secrets)\s*:$/i.test(txt) && !/(allez\s+à|livre\s+des\s+secrets)\s*:$/i.test(combinedTxt)) return null;
    const pi = pageInfoMap.get(l._page);
    if (!pi) return null;
    const col = l.col;
    const sameColLines = l._allColLines;
    const myIdx = sameColLines.indexOf(l);
    const nextLine = myIdx >= 0 ? sameColLines.slice(myIdx + 1).find(x => x.rawTextNoIcons.length > 0) : null;
    const yStart = l.y + 3;
    const yEnd = nextLine ? nextLine.y - 3 : 805;

    function findDialBand(targetPi, targetCol, bandYMin, bandYMax) {
      if (!targetPi || bandYMax - bandYMin < 35) return null;
      const xMin = targetCol === 0 ? 35 : 285;
      const xMax = targetCol === 0 ? 360 : 595;
      const candidates = targetPi.rawImages.filter(im =>
        im.h >= 60 && im.h <= 125 && im.w >= 60 && im.w <= 300 &&
        im.x >= xMin && (im.x + im.w) <= xMax &&
        im.y >= bandYMin && (im.y + im.h) <= bandYMax
      );
      if (candidates.length === 0) return null;
      // Pick the topmost horizontal row of dial-cup images
      candidates.sort((a, b) => a.y - b.y || a.x - b.x);
      const anchorY = candidates[0].y;
      const row = candidates.filter(im => Math.abs(im.y - anchorY) <= 15);
      let minX = 999, minY = 999, maxX = -999, maxY = -999;
      for (const im of row) {
        minX = Math.min(minX, im.x); minY = Math.min(minY, im.y);
        maxX = Math.max(maxX, im.x + im.w); maxY = Math.max(maxY, im.y + im.h);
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
    if (!band && yEnd - yStart < 95) {
      // Dial wrapped to top of next column or next page
      if (col === 0) {
        band = findDialBand(pi, 1, 25, 165);
      } else {
        band = findDialBand(pageInfoMap.get(l._page + 1), 0, 25, 165);
      }
    }
    if (!band || band.maxY - band.minY < 32 || band.maxX - band.minX < 50) return null;
    const fname = `dial_p${pi.pageNum}_c${col}_${Math.round(l.y)}.png`;
    cropPagePng(band.pageNum, { x1: band.minX, y1: band.minY, x2: band.maxX, y2: band.maxY }, band.vpHeight, path.join(OUT_ASSETS, 'dials', fname));
    return { type: 'dial', src: `/journal-assets/dials/${fname}`, alt: 'Combinaison de cadrans à déchiffrer' };
  }

  while (i < lines.length) {
    const l = lines[i];

    // Special subheadings (like Règles de Tuathan in Secret 605)
    if (l.maxH >= 15 && l.rawTextNoIcons.length > 2) {
      blocks.push({ type: 'subheading', text: l.rawTextNoIcons });
      i++;
      continue;
    }

    // Bullet list (choices)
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
          const relX = (ln) => ln.x - (ln.col === 1 ? 314 : 56) - (ln._page % 2 === 1 ? 9 : 0);
          if (isBulletLine(nl)) {
            if (nl._page === bulletLine._page && nl.col === bulletLine.col && nl.x > bulletX + 8) {
              // Nested sub-bullet!
              const subLines = [stripBulletToken(nl)];
              i++;
              while (i < lines.length && !isBulletLine(lines[i]) && lines[i].maxH < 15 && lines[i].x > nl.x + 5 && lines[i].y - subLines[subLines.length-1].y < 16) {
                subLines.push(lines[i]);
                i++;
              }
              subitems.push({ runs: linesToRuns(subLines) });
              continue;
            } else {
              break;
            }
          }
          // Continuation of this bullet? (indented past bulletX relative to its column, close vertical gap)
          const prevLine = mainLines[mainLines.length - 1];
          const sameCol = nl._page === prevLine._page && nl.col === prevLine.col;
          const isClose = !sameCol ? true : (nl.y - prevLine.y < 15.5);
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

    // Regular paragraph: collect lines until blank gap (>14.5px), bullet, heading, or dial
    const paraLines = [l];
    let dialBlock = detectDialAfterLine(l);
    i++;
    while (i < lines.length && !dialBlock) {
      const nl = lines[i];
      if (isBulletLine(nl) || nl.maxH >= 15) break;
      const prev = paraLines[paraLines.length - 1];
      const sameCol = nl._page === prev._page && nl.col === prev.col;
      if (sameCol && (nl.y - prev.y) > 14.2) break;
      const prevAllItalic = prev.tokens.filter(t=>t.kind==='text').every(t=>t.font==='g_d0_f2'||t.font==='g_d0_f8'||t.font==='g_d0_f15');
      const nextAllItalic = nl.tokens.filter(t=>t.kind==='text').every(t=>t.font==='g_d0_f2'||t.font==='g_d0_f8'||t.font==='g_d0_f15');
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

// ==========================================
// MAIN EXTRACTION
// ==========================================
console.log('Analyzing PDF pages 6..195...');
const pageInfos = new Map();
for (let p = 6; p <= 195; p++) {
  if (p === 153 || p === 154 || p === 189) continue;
  pageInfos.set(p, await analyzePage(p));
}

// 1. Group Lieux (pages 6..152)
const lieuxGroups = [];
let currentLieu = null;
for (let p = 6; p <= 152; p++) {
  const pi = pageInfos.get(p);
  const tid = pi.tabId;
  if (tid && (!currentLieu || currentLieu.id !== tid)) {
    currentLieu = { id: tid, pages: [p] };
    lieuxGroups.push(currentLieu);
  } else if (currentLieu) {
    currentLieu.pages.push(p);
  }
}

console.log(`Found ${lieuxGroups.length} Lieux.`);

const locations = {};
const encountersSaved = new Set();

for (const lg of lieuxGroups) {
  const firstPage = pageInfos.get(lg.pages[0]);
  const maxAllowedX = lg.id === '199' ? 580 : 310;
  let bMinX = 999, bMinY = 999, bMaxX = -999, bMaxY = -999;
  for (const im of firstPage.rawImages) {
    if (im.x >= 45 && im.x + im.w <= maxAllowedX && im.y >= 32 && im.y + im.h <= 355 && im.w > 25 && im.h > 25 && im.w < 580) {
      bMinX = Math.min(bMinX, im.x); bMinY = Math.min(bMinY, im.y);
      bMaxX = Math.max(bMaxX, im.x + im.w); bMaxY = Math.max(bMaxY, im.y + im.h);
    }
  }
  const bannerBox = { x1: bMinX - 4, y1: bMinY - 4, x2: bMaxX + 4, y2: bMaxY + 12 };
  const bannerFile = `${lg.id}.png`;
  cropPagePng(lg.pages[0], { x1: bMinX, y1: bMinY, x2: bMaxX, y2: bMaxY }, firstPage.vp.height, path.join(OUT_ASSETS, 'locations', bannerFile));

  // Extract title text inside banner
  const titleItems = firstPage.textItems
    .filter(it => insideBox(it.x, it.y, bannerBox, 5) && it.h >= 16 && it.str.trim() !== lg.id)
    .sort((a, b) => Math.round(a.y / 10) - Math.round(b.y / 10) || a.x - b.x);
  const rawTitle = titleItems.map(t => t.str.trim()).join(' ').replace(/\s+/g, ' ').replace(/(^|\s)([A-ZÀ-Ü])\s+([A-ZÀ-Ü]{2,})/g, '$1$2$3');
  // Title case nicely
  const name = rawTitle.toLowerCase().replace(/(^|[\s’-])([a-zà-ü])/g, (m, p1, p2) => p1 + p2.toUpperCase()).replace(/\b(De|Du|Des|La|Le|Les|À|L’|D’|En|Sous)\b/g, (m, w, off) => off === 0 ? w : w.toLowerCase());

  // Separate Special Boxes (RÊVE / CAUCHEMAR / MENHIR) vs normal content lines
  const specialBoxes = [];
  const mainLines = [];

  for (const p of lg.pages) {
    const pi = pageInfos.get(p);
    // Find which mergedRects contain RÊVE/CAUCHEMAR/MENHIR headers
    const allLinesRaw = buildLines(pi, (tok) => {
      if (p === lg.pages[0] && insideBox(tok.x, tok.y, bannerBox, 5) && (lg.id === '199' || tok.x <= 308)) return false;
      if (pi.encounterBoxes.some(eb => insideBox(tok.x, tok.y, { ...eb, x1: 426 }, 2))) return false;
      if (p === 144 && tok.y > 300) return false; // Page 144 Table 1 & Table 2 handled structurally
      return true;
    });

    const boxRectsForPage = [];
    const specialHdrRe = /^(?:RÊVE\s+ET\s+CAUCHEMAR(?:\s+|$)|(?:RÊVE|CAUCHEMAR|MENHIR)$)/i;
    const stripInlineCombinedHeader = (line) => {
      let remaining = 'Rêve et Cauchemar';
      const newTokens = [];
      let stripping = true;
      for (const tok of line.tokens) {
        if (!stripping || tok.kind !== 'text') {
          stripping = false;
          newTokens.push(tok);
          continue;
        }
        const s = tok.str;
        const m = s.match(/^\s*Rêve\s+et\s+Cauchemar\s*/i);
        if (m && remaining) {
          remaining = '';
          const rest = s.slice(m[0].length);
          if (rest) newTokens.push({ ...tok, str: rest });
          stripping = false;
        } else {
          newTokens.push(tok);
          stripping = false;
        }
      }
      const plainText = newTokens.map(t => t.kind === 'text' ? t.str : ` [[icon:${t.iconId}]] `).join('').replace(/\s+/g, ' ').trim();
      const rawTextNoIcons = newTokens.filter(t => t.kind === 'text').map(t => t.str).join('').replace(/\s+/g, ' ').trim();
      return { ...line, tokens: newTokens, plainText, rawTextNoIcons };
    };

    for (const r of pi.mergedRects) {
      const insideLines = allLinesRaw.filter(l => l.x >= r.x1 - 5 && l.x <= r.x2 + 5 && l.y >= r.y1 && l.y <= r.y2);
      const hasSpecialHeader = insideLines.some(l => l.y <= r.y2 - 15 && specialHdrRe.test(l.rawTextNoIcons));
      if (hasSpecialHeader) {
        // Restrict box height to start at header line top (-18pt) so preceding unboxed content is never swallowed
        const firstHdr = insideLines.find(l => l.y <= r.y2 - 15 && specialHdrRe.test(l.rawTextNoIcons));
        const effectiveRect = { ...r, y1: Math.max(r.y1, firstHdr.y - 22) };
        const boxLines = insideLines.filter(l => l.y >= effectiveRect.y1);
        boxRectsForPage.push(effectiveRect);
        // Split boxLines into RÊVE, CAUCHEMAR, RÊVE_ET_CAUCHEMAR, MENHIR sub-boxes
        let curType = null, curBuf = [];
        for (const il of boxLines) {
          il._page = p;
          il._allColLines = boxLines;
          if (/^RÊVE\s+ET\s+CAUCHEMAR(?:\s+|$)/i.test(il.rawTextNoIcons)) {
            if (curType && curBuf.length > 0) {
              specialBoxes.push({ type: curType, blocks: parseBlocksFromLines(curBuf, pageInfos) });
            }
            curType = 'RÊVE_ET_CAUCHEMAR';
            curBuf = [];
            const stripped = stripInlineCombinedHeader(il);
            if (stripped.rawTextNoIcons.length > 0) curBuf.push(stripped);
          } else if (/^(RÊVE|CAUCHEMAR|MENHIR)$/i.test(il.rawTextNoIcons)) {
            if (curType && curBuf.length > 0) {
              specialBoxes.push({ type: curType, blocks: parseBlocksFromLines(curBuf, pageInfos) });
            }
            curType = il.rawTextNoIcons.toUpperCase();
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

    // Collect non-box lines: on first page of Lieu (except 199), col 1's intro before first section goes BEFORE col 0!
    const col0Lines = allLinesRaw.filter(l => l.col === 0 && !boxRectsForPage.some(r => l.x >= r.x1 - 5 && l.x <= r.x2 + 5 && l.y >= r.y1 && l.y <= r.y2));
    const col1Lines = allLinesRaw.filter(l => l.col === 1 && !boxRectsForPage.some(r => l.x >= r.x1 - 5 && l.x <= r.x2 + 5 && l.y >= r.y1 && l.y <= r.y2));
    for (const cl of col0Lines) { cl._page = p; cl._allColLines = col0Lines; }
    for (const cl of col1Lines) { cl._page = p; cl._allColLines = col1Lines; }

    if (p === lg.pages[0] && lg.id !== '199') {
      const firstSecInCol1Idx = col1Lines.findIndex(l => l.maxH >= 16 && /^\d{1,2}$/.test(l.rawTextNoIcons) && l.x > 310 && l.x < 335);
      let introEndIdx = firstSecInCol1Idx === -1 ? col1Lines.length : firstSecInCol1Idx;
      // Use the PDF intro background box (introBox.y2) when available so multi-paragraph intros stay intact
      // and col 0 overflow lines below the intro box never leak into intro.
      if (firstPage.introBox && introEndIdx > 0) {
        const outOfBoxIdx = col1Lines.findIndex(l => l.y > firstPage.introBox.y2 + 3);
        if (outOfBoxIdx !== -1 && outOfBoxIdx < introEndIdx) {
          introEndIdx = outOfBoxIdx;
        }
      } else if (col0Lines.length > 0 && introEndIdx > 0) {
        for (let k = 0; k < introEndIdx; k++) {
          const cur = col1Lines[k];
          const nxt = k + 1 < introEndIdx ? col1Lines[k + 1] : null;
          const gap = nxt ? (nxt.y - cur.y) : 0;
          if (cur.y >= bannerBox.y2 - 35 && /fin de l’exploration|à l’entrée \d+\.?|effectuez un autre choix|remplacez-la par le lieu/i.test(cur.rawTextNoIcons) && nxt && gap > 13.5 && !nxt.rawTextNoIcons.startsWith('o')) {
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

    // Crop any encounter box on this page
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

  // Split mainLines into intro + sections
  const introLines = [];
  const sections = {};
  let currentSecId = null;
  let currentSecLines = [];
  let currentSecPages = new Set();

  function flushSection() {
    if (!currentSecId) return;
    const blocks = parseBlocksFromLines(currentSecLines, pageInfos);
    sections[currentSecId] = { id: currentSecId, blocks, _lines: currentSecLines };
    currentSecLines = [];
    currentSecPages = new Set();
  }

  for (const l of mainLines) {
    // Detect section header: large bold number at column left margin (56, 65, 314, 323)
    const isColStart = l.x < 78 || (l.x > 305 && l.x < 335);
    const isSecNum = l.maxH >= 16 && /^\d{1,2}$/.test(l.rawTextNoIcons) && isColStart;
    if (isSecNum) {
      flushSection();
      currentSecId = l.rawTextNoIcons;
      currentSecPages.add(l._page);
    } else if (currentSecId) {
      currentSecLines.push(l);
      currentSecPages.add(l._page);
    } else {
      introLines.push(l);
    }
  }
  flushSection();

  const introBlocks = parseBlocksFromLines(introLines, pageInfos);

  // Special Page 144 (Lieu 199 TUATHAN) Tables!
  if (lg.id === '199' && sections['1']) {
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
          text: 'Résolvez 1 rencontre violette, puis lancez de nouveau les dés. Si vous obtenez ce résultat la seconde fois, gagnez 1 pion Quête à la place.'
        }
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
          text: 'Piochez 2 rencontres violettes et résolvez celle dotée de la valeur la plus élevée, puis lancez de nouveau les dés. Si vous obtenez ce résultat la seconde fois, gagnez 1 pion Quête à la place.'
        }
      }
    );
  }

  // Attach encounters in Lieu by closest col 1 section above ef.y
  for (const p of lg.pages) {
    const pi = pageInfos.get(p);
    if (!pi._encFiles) continue;
    for (const ef of pi._encFiles) {
      let bestSec = null, bestMaxY = -1;
      for (const sec of Object.values(sections)) {
        const ys = sec._lines.filter(l => l._page === p && l.col === 1 && l.y < ef.y).map(l => l.y);
        if (ys.length > 0) {
          const my = Math.max(...ys);
          if (my > bestMaxY) { bestMaxY = my; bestSec = sec; }
        }
      }
      if (bestSec) {
        bestSec.blocks.push({ type: 'encounter', src: `/journal-assets/encounters/${ef.fname}` });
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
    bannerSrc: `/journal-assets/locations/${bannerFile}`,
    intro: introBlocks,
    sections,
    specialBoxes
  };
}

// 2. Parse Secrets (pages 155..195)
const secretLines = [];
for (let p = 155; p <= 195; p++) {
  if (p === 189) continue;
  const pi = pageInfos.get(p);
  const allLinesRaw = buildLines(pi, (tok) => {
    if (pi.encounterBoxes.some(eb => insideBox(tok.x, tok.y, { ...eb, x1: 426 }, 2))) return false;
    return true;
  });
  for (const col of [0, 1]) {
    const colLines = allLinesRaw.filter(l => l.col === col);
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
  secrets[curSec.id] = { id: curSec.id, page: curSec.page, blocks, _lines: curSecLines };
  curSecLines = [];
}

for (const l of secretLines) {
  const isColStart = l.x < 78 || (l.x > 305 && l.x < 335) || (l._page === 195 && l.rawTextNoIcons === '801');
  const isSecretNum = l.maxH >= 16 && /^\d{1,3}$/.test(l.rawTextNoIcons) && isColStart;
  if (isSecretNum) {
    flushSecret();
    curSec = { id: l.rawTextNoIcons, page: l._page };
  } else if (curSec) {
    curSecLines.push(l);
  }
}
flushSecret();

// Attach encounter cards in Secrets by closest col 1 secret directly above ef.y
for (let p = 155; p <= 195; p++) {
  if (p === 189) continue;
  const pi = pageInfos.get(p);
  if (!pi._encFiles) continue;
  for (const ef of pi._encFiles) {
    let bestSec = null, bestMaxY = -1;
    for (const sec of Object.values(secrets)) {
      const ys = sec._lines.filter(l => l._page === p && l.col === 1 && l.y < ef.y).map(l => l.y);
      if (ys.length > 0) {
        const my = Math.max(...ys);
        if (my > bestMaxY) { bestMaxY = my; bestSec = sec; }
      }
    }
    if (bestSec) {
      bestSec.blocks.push({ type: 'encounter', src: `/journal-assets/encounters/${ef.fname}` });
      ef._attached = true;
    }
  }
}
for (const sec of Object.values(secrets)) delete sec._lines;

// Attach any remaining unattached encounters (safety fallback)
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
    const runLists = b.runs ? [b.runs] : b.items ? b.items.flatMap(it => [it.runs, ...(it.subitems || []).map(s => s.runs)]) : [];
    for (const runs of runLists) {
      const txt = runs.filter(r => r.t === 'text').map(r => r.v).join('');
      for (const m of txt.matchAll(/(?:(\d+)\s*(?:re|e)\s+partie\s+du\s+)?statut\s*«\s*([^»]+)\s*»/gi)) {
        recordStatus(m[2], m[1] ? Number(m[1]) : 1);
      }
      for (const m of txt.matchAll(/(\d+)\s+parties(?:\s+différentes)?\s+du\s+statut\s*«\s*([^»]+)\s*»/gi)) {
        recordStatus(m[2], Number(m[1]));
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

const statuses = [...statusMap.values()]
  .sort((a, b) => a.name.localeCompare(b.name, 'fr'));

const outputObj = {
  icons: iconsRegistry,
  statuses,
  locations,
  secrets
};

const jsContent = `// Auto-generated from Tainted Grail FR Exploration Journal PDF by scripts/extract_journal.mjs\nexport const JOURNAL_DATA = ${JSON.stringify(outputObj, null, 2)};\n`;
fs.writeFileSync(OUT_DATA, jsContent);

console.log(`Done!`);
console.log(`- Locations: ${Object.keys(locations).length}`);
console.log(`- Secrets: ${Object.keys(secrets).length}`);
console.log(`- Statuses: ${statuses.length}`);
console.log(`- Icons: ${Object.keys(iconsRegistry).length}`);
console.log(`- Encounters saved: ${encountersSaved.size}`);
console.log(`- Dials saved: ${fs.readdirSync(path.join(OUT_ASSETS, 'dials')).length}`);
console.log(`- Output file: ${OUT_DATA} (${(fs.statSync(OUT_DATA).size / 1024 / 1024).toFixed(2)} MB)`);
