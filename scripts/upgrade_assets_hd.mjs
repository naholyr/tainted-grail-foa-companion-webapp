import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { execSync } from 'child_process';
import * as pdfjsLib from '/tmp/pdf-tools/node_modules/pdfjs-dist/legacy/build/pdf.mjs';
import {
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFRawStream,
  decodePDFRawStream,
} from '/tmp/pdf-tools/node_modules/pdf-lib/cjs/index.js';
import { PNG } from '/tmp/pdf-tools/node_modules/pngjs/lib/png.js';

/**
 * Lightweight batched HD upgrader for Tainted Grail FR Exploration Journal assets.
 * Upgrades:
 *  - 4 inline status icons (public/journal-assets/icons/*.png) from VO 300 DPI XObjects
 *  - 12 encounter cards (public/journal-assets/encounters/*.png) rendered at 450 DPI with VO 300 DPI raster XObjects patched in
 *  - 138 dial bands (public/journal-assets/dials/*.png) rendered in batches of 20 pages at 300 DPI with CTM-aware sliced cup patching
 */

const VF_PDF = process.argv[2] || '/tmp/tg_vf.pdf';
const VO_PDF = process.argv[3] || '/tmp/tg_vo.pdf';
const OUT_ASSETS = 'public/journal-assets';
const TMP_RENDER = '/tmp/hd_render';
fs.mkdirSync(TMP_RENDER, { recursive: true });

function mulMat(m1, m2) {
  return [
    m1[0] * m2[0] + m1[2] * m2[1], m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3], m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4], m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

function toRgbBuffer(obj) {
  const { width, height, data, kind } = obj;
  const step = kind === 2 ? 3 : kind === 3 ? 4 : 0;
  if (!step || !data) return null;
  const rgb = Buffer.alloc(width * height * 3);
  for (let i = 0; i < width * height; i++) {
    rgb[i * 3] = data[i * step];
    rgb[i * 3 + 1] = data[i * step + 1];
    rgb[i * 3 + 2] = data[i * step + 2];
  }
  return { width, height, rgb };
}

function orientRgb(rgbObj, flipX, flipY) {
  if (!flipX && !flipY) return rgbObj;
  const { width: w, height: h, rgb: src } = rgbObj;
  const out = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) {
    const sy = flipY ? h - 1 - y : y;
    for (let x = 0; x < w; x++) {
      const sx = flipX ? w - 1 - x : x;
      const si = (sy * w + sx) * 3;
      const di = (y * w + x) * 3;
      out[di] = src[si];
      out[di + 1] = src[si + 1];
      out[di + 2] = src[si + 2];
    }
  }
  return { width: w, height: h, rgb: out };
}

function downsample(src, tw, th) {
  const out = Buffer.alloc(tw * th * 3);
  const sx = src.width / tw;
  const sy = src.height / th;
  for (let y = 0; y < th; y++) {
    const y0 = Math.floor(y * sy);
    const y1 = Math.max(y0 + 1, Math.min(src.height, Math.ceil((y + 1) * sy)));
    for (let x = 0; x < tw; x++) {
      const x0 = Math.floor(x * sx);
      const x1 = Math.max(x0 + 1, Math.min(src.width, Math.ceil((x + 1) * sx)));
      let r = 0, g = 0, b = 0, c = 0;
      for (let yy = y0; yy < y1; yy++) {
        for (let xx = x0; xx < x1; xx++) {
          const idx = (yy * src.width + xx) * 3;
          r += src.rgb[idx];
          g += src.rgb[idx + 1];
          b += src.rgb[idx + 2];
          c++;
        }
      }
      const di = (y * tw + x) * 3;
      out[di] = Math.round(r / c);
      out[di + 1] = Math.round(g / c);
      out[di + 2] = Math.round(b / c);
    }
  }
  return out;
}

function scoreMatch(bufA, bufB) {
  let sumSq = 0, meanA = 0, meanB = 0;
  const n = bufA.length;
  for (let i = 0; i < n; i++) {
    meanA += bufA[i];
    meanB += bufB[i];
  }
  meanA /= n;
  meanB /= n;
  let num = 0, denA = 0, denB = 0;
  for (let i = 0; i < n; i++) {
    const da = bufA[i] - meanA;
    const db = bufB[i] - meanB;
    num += da * db;
    denA += da * da;
    denB += db * db;
    const diff = bufA[i] - bufB[i];
    sumSq += diff * diff;
  }
  const rmse = Math.sqrt(sumSq / n);
  const corr = denA > 1 && denB > 1 ? num / Math.sqrt(denA * denB) : rmse < 5 ? 1 : 0;
  return { rmse, corr };
}

function isBgParchmentTile(vf) {
  if (
    vf.w >= 70 && vf.h >= 70 && (
      Math.abs(vf.x - 438.2) < 1.5 ||
      Math.abs(vf.x - 510.0) < 1.5 ||
      Math.abs(vf.x - 222.5) < 1.5 ||
      Math.abs(vf.x - 6.7) < 1.5
    )
  ) return true;
  if (vf.w > 60 && vf.h > 60) {
    const { rgb } = vf.rgbObj;
    let mean = 0;
    for (let i = 0; i < rgb.length; i++) mean += rgb[i];
    mean /= rgb.length;
    let varSum = 0;
    for (let i = 0; i < rgb.length; i++) {
      const d = rgb[i] - mean;
      varSum += d * d;
    }
    const std = Math.sqrt(varSum / rgb.length);
    if (mean > 215 && std < 12) return true;
  }
  return false;
}

async function getPageImages(doc, pageNum, decodeFilter = null) {
  const page = await doc.getPage(pageNum);
  const vp = page.getViewport({ scale: 1 });
  const ops = await page.getOperatorList();
  let ctm = [1, 0, 0, 1, 0, 0];
  const stack = [], list = [], allBoxes = [], seen = new Set();
  let markerY = null;

  for (let i = 0; i < ops.fnArray.length; i++) {
    const fn = ops.fnArray[i], args = ops.argsArray[i];
    if (fn === pdfjsLib.OPS.save) stack.push([...ctm]);
    else if (fn === pdfjsLib.OPS.restore) ctm = stack.pop() || [1, 0, 0, 1, 0, 0];
    else if (fn === pdfjsLib.OPS.transform) ctm = mulMat(ctm, args);
    else if (fn === pdfjsLib.OPS.paintImageXObject) {
      const name = args[0];
      const pts = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) => [
        ctm[0] * u + ctm[2] * v + ctm[4],
        vp.height - (ctm[1] * u + ctm[3] * v + ctm[5]),
      ]);
      const x = Math.min(...pts.map((p) => p[0]));
      const y = Math.min(...pts.map((p) => p[1]));
      const w = Math.max(...pts.map((p) => p[0])) - x;
      const h = Math.max(...pts.map((p) => p[1])) - y;
      allBoxes.push({ name, x, y, w, h });
      if (x >= 578 && x <= 590 && w >= 16 && w <= 26 && h >= 240 && h <= 260) markerY = y;

      if (!seen.has(name) && (!decodeFilter || decodeFilter(x, y, w, h))) {
        seen.add(name);
        let obj = null;
        try { obj = page.objs.get(name); } catch {}
        const rgbObj = obj ? toRgbBuffer(obj) : null;
        if (rgbObj && rgbObj.width >= 3 && rgbObj.height >= 3) {
          const flipX = ctm[0] < 0;
          const flipY = ctm[3] < 0;
          list.push({
            name, x, y, w, h, flipX, flipY,
            rgbObj,
            visualRgbObj: orientRgb(rgbObj, flipX, flipY),
            downCache: new Map(),
          });
        }
      }
    }
  }
  page.cleanup();
  return { list, allBoxes, vpHeight: vp.height, markerY };
}

function getPdfLibImagePlacements(doc, pageIdx, vpHeight) {
  const page = doc.getPage(pageIdx);
  const xoDict = page.node.Resources().lookup(PDFName.of('XObject'));
  const contents = page.node.Contents();
  let rawBytes = '';
  const collect = (ref) => {
    const s = doc.context.lookup(ref);
    if (s && s.contents) rawBytes += Buffer.from(decodePDFRawStream(s).decode()).toString('latin1') + '\n';
    else if (Array.isArray(s?.array)) for (const item of s.array) collect(item);
  };
  if (contents.array) for (const item of contents.array) collect(item);
  else collect(page.node.get(PDFName.of('Contents')));

  let ctm = [1, 0, 0, 1, 0, 0];
  const stack = [], placements = new Map(), numBuf = [];
  const tokens = rawBytes.match(/\/[A-Za-z0-9_.-]+|[-+]?(?:\d*\.\d+|\d+)|\b(?:q|Q|cm|Do)\b/g) || [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t === 'q') { stack.push([...ctm]); numBuf.length = 0; }
    else if (t === 'Q') { ctm = stack.pop() || [1, 0, 0, 1, 0, 0]; numBuf.length = 0; }
    else if (t === 'cm') { if (numBuf.length >= 6) ctm = mulMat(ctm, numBuf.slice(-6).map(Number)); numBuf.length = 0; }
    else if (t === 'Do') {
      const prev = tokens[i - 1];
      if (prev && prev.startsWith('/')) {
        const key = prev.slice(1);
        if (!placements.has(key)) {
          const ref = xoDict.get(PDFName.of(key));
          const obj = ref ? doc.context.lookup(ref) : null;
          if (obj?.dict?.get(PDFName.of('Subtype'))?.toString() === '/Image') {
            const pts = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) => [
              ctm[0] * u + ctm[2] * v + ctm[4],
              vpHeight - (ctm[1] * u + ctm[3] * v + ctm[5]),
            ]);
            const x = Math.min(...pts.map((p) => p[0]));
            const y = Math.min(...pts.map((p) => p[1]));
            const w = Math.max(...pts.map((p) => p[0])) - x;
            const h = Math.max(...pts.map((p) => p[1])) - y;
            placements.set(key, {
              key, ref, obj, x, y, w, h,
              nw: obj.dict.get(PDFName.of('Width'))?.asNumber(),
              nh: obj.dict.get(PDFName.of('Height'))?.asNumber(),
            });
          }
        }
      }
      numBuf.length = 0;
    } else if (!t.startsWith('/')) numBuf.push(t);
  }
  return [...placements.values()];
}

function patchStream(vfDoc, pd, rgbObj) {
  const compressed = zlib.deflateSync(rgbObj.rgb);
  const newDict = pd.obj.dict.clone(vfDoc.context);
  newDict.set(PDFName.of('Width'), PDFNumber.of(rgbObj.width));
  newDict.set(PDFName.of('Height'), PDFNumber.of(rgbObj.height));
  newDict.set(PDFName.of('ColorSpace'), PDFName.of('DeviceRGB'));
  newDict.set(PDFName.of('BitsPerComponent'), PDFNumber.of(8));
  newDict.set(PDFName.of('Filter'), PDFName.of('FlateDecode'));
  newDict.delete(PDFName.of('DecodeParms'));
  newDict.set(PDFName.of('Length'), PDFNumber.of(compressed.length));
  vfDoc.context.assign(pd.ref, PDFRawStream.of(newDict, compressed));
}

function saveRgbPng(rgbObj, outPath) {
  const png = new PNG({ width: rgbObj.width, height: rgbObj.height });
  for (let i = 0; i < rgbObj.width * rgbObj.height; i++) {
    png.data[i * 4] = rgbObj.rgb[i * 3];
    png.data[i * 4 + 1] = rgbObj.rgb[i * 3 + 1];
    png.data[i * 4 + 2] = rgbObj.rgb[i * 3 + 2];
    png.data[i * 4 + 3] = 255;
  }
  fs.writeFileSync(outPath, PNG.sync.write(png));
}

function groupAndCompositeCups(items, canvasSize) {
  const frags = items.filter((im) => im.x >= 40 && im.x + im.w <= 590 && im.w >= 15 && im.w <= 95 && im.h >= 15 && im.h <= 95);
  const rows = [];
  for (const f of [...frags].sort((a, b) => a.y - b.y || a.x - b.x)) {
    let r = rows.find((rr) => f.y >= rr.yMin - 2 && f.y + f.h <= rr.yMin + 96);
    if (!r) { r = { yMin: f.y, yMax: f.y + f.h, items: [] }; rows.push(r); }
    r.items.push(f);
    r.yMax = Math.max(r.yMax, f.y + f.h);
  }
  const cups = [];
  for (const r of rows) {
    if (r.yMax - r.yMin < 70 || r.items.reduce((s, f) => Math.max(s, f.x + f.w), 0) - Math.min(...r.items.map((f) => f.x)) < 150) continue;
    const colGroups = [];
    for (const f of [...r.items].sort((a, b) => a.x - b.x)) {
      let g = colGroups.find((gg) => f.x < gg.x0 + 72);
      if (!g) { g = { x0: f.x, x1: f.x + f.w, items: [] }; colGroups.push(g); }
      g.items.push(f);
      g.x0 = Math.min(g.x0, f.x);
      g.x1 = Math.max(g.x1, f.x + f.w);
    }
    for (const g of colGroups) {
      const cupX = g.x0, cupY = r.yMin;
      const cupW = Math.max(85, g.x1 - g.x0), cupH = Math.max(85, r.yMax - r.yMin);
      const whole = g.items.find((f) => f.w >= 84 && f.h >= 84);
      let finalRgb;
      if (whole) {
        const src = whole.visualRgbObj;
        const rgb = Buffer.alloc(canvasSize * canvasSize * 3);
        for (let py = 0; py < canvasSize; py++) {
          const sy = Math.min(src.height - 1, Math.floor((py / canvasSize) * src.height));
          for (let px = 0; px < canvasSize; px++) {
            const sx = Math.min(src.width - 1, Math.floor((px / canvasSize) * src.width));
            const si = (sy * src.width + sx) * 3, di = (py * canvasSize + px) * 3;
            rgb[di] = src.rgb[si]; rgb[di + 1] = src.rgb[si + 1]; rgb[di + 2] = src.rgb[si + 2];
          }
        }
        finalRgb = { width: canvasSize, height: canvasSize, rgb };
      } else {
        const rgb = Buffer.alloc(canvasSize * canvasSize * 3, 240);
        for (const f of g.items) {
          const src = f.visualRgbObj;
          const dx0 = Math.round(((f.x - cupX) / cupW) * canvasSize);
          const dy0 = Math.round(((f.y - cupY) / cupH) * canvasSize);
          const dx1 = Math.min(canvasSize, Math.round(((f.x + f.w - cupX) / cupW) * canvasSize));
          const dy1 = Math.min(canvasSize, Math.round(((f.y + f.h - cupY) / cupH) * canvasSize));
          const dw = Math.max(1, dx1 - dx0), dh = Math.max(1, dy1 - dy0);
          for (let py = 0; py < dh; py++) {
            const sy = Math.min(src.height - 1, Math.floor((py / dh) * src.height));
            for (let px = 0; px < dw; px++) {
              const sx = Math.min(src.width - 1, Math.floor((px / dw) * src.width));
              const si = (sy * src.width + sx) * 3, di = ((dy0 + py) * canvasSize + (dx0 + px)) * 3;
              rgb[di] = src.rgb[si]; rgb[di + 1] = src.rgb[si + 1]; rgb[di + 2] = src.rgb[si + 2];
            }
          }
        }
        finalRgb = { width: canvasSize, height: canvasSize, rgb };
      }
      cups.push({
        cupX, cupY, cupW, cupH,
        items: g.items,
        rgbObj: finalRgb,
        thumb: downsample(finalRgb, 24, 24),
        isFullHd: g.items.every((f) => f.rgbObj.width / f.w >= 3.5),
      });
    }
  }
  return cups;
}

function cropRgbFraction(rgbObj, u0, v0, u1, v1) {
  const x0 = Math.max(0, Math.floor(u0 * rgbObj.width));
  const y0 = Math.max(0, Math.floor(v0 * rgbObj.height));
  const x1 = Math.min(rgbObj.width, Math.ceil(u1 * rgbObj.width));
  const y1 = Math.min(rgbObj.height, Math.ceil(v1 * rgbObj.height));
  const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0);
  const rgb = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) {
    const srcOff = ((y0 + y) * rgbObj.width + x0) * 3;
    rgbObj.rgb.copy(rgb, y * w * 3, srcOff, srcOff + w * 3);
  }
  return { width: w, height: h, rgb };
}

const vfPdfJs = await pdfjsLib.getDocument({ data: new Uint8Array(fs.readFileSync(VF_PDF)), verbosity: 0 }).promise;
const voPdfJs = await pdfjsLib.getDocument({ data: new Uint8Array(fs.readFileSync(VO_PDF)), verbosity: 0 }).promise;

// 1. Upgrade 4 inline icons
console.log('[1/3] Upgrading inline icons...');
const voIconCandidates = [];
for (const p of [165, 171, 173, 177, 179]) {
  const { list } = await getPageImages(voPdfJs, p);
  for (const im of list) {
    if (im.rgbObj.width >= 44 && im.rgbObj.width <= 68 && im.rgbObj.height >= 44 && im.rgbObj.height <= 68) {
      voIconCandidates.push(im);
    }
  }
}
for (const iconName of ['sante', 'energie', 'terreur', 'marqueur']) {
  const iconPath = path.join(OUT_ASSETS, 'icons', `${iconName}.png`);
  const curPng = PNG.sync.read(fs.readFileSync(iconPath));
  const curRgb = Buffer.alloc(curPng.width * curPng.height * 3);
  for (let i = 0; i < curPng.width * curPng.height; i++) {
    curRgb[i * 3] = curPng.data[i * 4];
    curRgb[i * 3 + 1] = curPng.data[i * 4 + 1];
    curRgb[i * 3 + 2] = curPng.data[i * 4 + 2];
  }
  let best = null, bestScore = -Infinity;
  for (const vo of voIconCandidates) {
    if (iconName === 'marqueur' && (vo.rgbObj.width < 55 || vo.rgbObj.height < 55)) continue;
    if (iconName !== 'marqueur' && (vo.rgbObj.width > 50 || vo.rgbObj.height > 50)) continue;
    const k = `${curPng.width}x${curPng.height}`;
    if (!vo.downCache.has(k)) vo.downCache.set(k, downsample(vo.rgbObj, curPng.width, curPng.height));
    const { rmse, corr } = scoreMatch(curRgb, vo.downCache.get(k));
    const score = corr * 100 - rmse;
    if (score > bestScore) { bestScore = score; best = vo; }
  }
  if (best) saveRgbPng(best.rgbObj, iconPath);
}

// 2. Upgrade 12 encounter cards (450 DPI)
console.log('[2/3] Upgrading 12 encounter cards...');
const encPages = fs.readdirSync(path.join(OUT_ASSETS, 'encounters'))
  .map((f) => +f.match(/enc_p(\d+)_/)?.[1])
  .filter(Boolean)
  .sort((a, b) => a - b);

const voEncByPage = new Map();
const globalVoSmallIcons = [];
const smallSeen = new Set();
for (const p of encPages) {
  const { list } = await getPageImages(voPdfJs, p);
  voEncByPage.set(p, list);
  for (const im of list) {
    if (im.rgbObj.width >= 35 && im.rgbObj.width <= 140 && im.rgbObj.height >= 35 && im.rgbObj.height <= 140) {
      const sig = `${im.rgbObj.width}x${im.rgbObj.height}_${im.rgbObj.rgb[0]}_${im.rgbObj.rgb[Math.floor(im.rgbObj.rgb.length / 2)]}`;
      if (!smallSeen.has(sig)) { smallSeen.add(sig); globalVoSmallIcons.push(im); }
    }
  }
}

const encVfDoc = await PDFDocument.load(fs.readFileSync(VF_PDF));
const encMeta = [];
for (const p of encPages) {
  const { list: vfImgs, vpHeight, markerY } = await getPageImages(vfPdfJs, p);
  const voImgs = voEncByPage.get(p);
  const placements = getPdfLibImagePlacements(encVfDoc, p - 1, vpHeight);
  for (const vf of vfImgs) {
    if (isBgParchmentTile(vf)) continue;
    const { width: vw, height: vh, rgb: vrgb } = vf.rgbObj;
    const pd = placements.find((pl) => pl.nw === vw && pl.nh === vh && Math.abs(pl.x - vf.x) < 0.5 && Math.abs(pl.y - vf.y) < 0.5);
    if (!pd) continue;
    const vfAspect = vf.w / vf.h;
    const pool = vw <= 40 && vh <= 40 ? [...voImgs, ...globalVoSmallIcons] : voImgs;
    let best = null, bestScore = -Infinity;
    for (const vo of pool) {
      if (vo.rgbObj.width < vw * 1.8 && vo.rgbObj.height < vh * 1.8) continue;
      const voAspect = vo.w / vo.h;
      if (Math.abs(vfAspect - voAspect) / Math.max(vfAspect, voAspect) > 0.25) continue;
      const k = `${vw}x${vh}`;
      if (!vo.downCache.has(k)) vo.downCache.set(k, downsample(vo.rgbObj, vw, vh));
      const { rmse, corr } = scoreMatch(vrgb, vo.downCache.get(k));
      if (corr > 0.5 && rmse < 75) {
        const score = corr * 100 - rmse;
        if (score > bestScore) { bestScore = score; best = vo; }
      }
    }
    if (best) patchStream(encVfDoc, pd, best.rgbObj);
  }
  encMeta.push({ p, markerY });
}

const PATCHED_ENC_PDF = path.join(TMP_RENDER, 'vf_enc_patched.pdf');
fs.writeFileSync(PATCHED_ENC_PDF, await encVfDoc.save());
const SCALE_450 = 450 / 72;
for (const { p, markerY } of encMeta) {
  const pngPath = path.join(TMP_RENDER, `enc_p${p}.png`);
  execSync(`gs -dNOPAUSE -dBATCH -q -sDEVICE=png16m -r450 -dFirstPage=${p} -dLastPage=${p} -sOutputFile=${pngPath} ${PATCHED_ENC_PDF}`);
  const src = PNG.sync.read(fs.readFileSync(pngPath));
  const box = { x1: 418, y1: Math.max(20, markerY - 8), x2: 608, y2: Math.min(805, markerY + 258) };
  const x1 = Math.max(0, Math.floor(box.x1 * SCALE_450));
  const y1 = Math.max(0, Math.floor(box.y1 * SCALE_450));
  const x2 = Math.min(src.width, Math.ceil(box.x2 * SCALE_450));
  const y2 = Math.min(src.height, Math.ceil(box.y2 * SCALE_450));
  const w = x2 - x1, h = y2 - y1;
  const out = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const si = ((y1 + y) * src.width + (x1 + x)) * 4;
      const di = (y * w + x) * 4;
      out.data[di] = src.data[si];
      out.data[di + 1] = src.data[si + 1];
      out.data[di + 2] = src.data[si + 2];
      out.data[di + 3] = 255;
    }
  }
  const outPath = path.join(OUT_ASSETS, 'encounters', `enc_p${p}_0.png`);
  fs.writeFileSync(outPath, PNG.sync.write(out));
  execSync(`convert "${outPath}" -strip -define png:compression-level=9 "${outPath}"`);
  fs.unlinkSync(pngPath);
}
fs.unlinkSync(PATCHED_ENC_PDF);

// 3. Upgrade 138 dials in batches of 20 pages at 300 DPI
console.log('[3/3] Upgrading 138 dial images in batches...');
const existingDials = fs.readdirSync(path.join(OUT_ASSETS, 'dials')).map((f) => {
  const m = f.match(/^dial_p(\d+)_c(\d+)_(\d+)\.png$/);
  const png = PNG.sync.read(fs.readFileSync(path.join(OUT_ASSETS, 'dials', f)));
  return { fname: f, page: +m[1], col: +m[2], yAnchor: +m[3], curW: png.width, curH: png.height };
});

const dialPagesNeeded = new Set();
for (const d of existingDials) {
  dialPagesNeeded.add(d.page);
  if (d.page + 1 <= 200) dialPagesNeeded.add(d.page + 1);
}
const sortedDialPages = [...dialPagesNeeded].sort((a, b) => a - b);

// Cache composited HD VO cups using compressed zlib + 24x24 thumb
const voCups = [];
const cupSeen = new Set();
for (const p of sortedDialPages) {
  const { list } = await getPageImages(voPdfJs, p, (x, y, w, h) => x >= 40 && x + w <= 590 && w >= 15 && w <= 95 && h >= 15 && h <= 95);
  for (const c of groupAndCompositeCups(list, 382)) {
    if (!c.isFullHd) continue;
    let sig = `${c.rgbObj.width}x${c.rgbObj.height}`;
    for (let k = 0; k < c.thumb.length; k += 144) sig += `_${c.thumb[k]}`;
    if (!cupSeen.has(sig)) {
      cupSeen.add(sig);
      voCups.push({ width: c.rgbObj.width, height: c.rgbObj.height, thumb: c.thumb, rgb: c.rgbObj.rgb });
    }
  }
}

const SCALE_150 = 150 / 72;
const SCALE_300 = 300 / 72;
const vfPageInfo = new Map();
for (const p of sortedDialPages) {
  const info = await getPageImages(vfPdfJs, p, (x, y, w, h) => x >= 40 && x + w <= 590 && w >= 15 && w <= 95 && h >= 15 && h <= 95);
  vfPageInfo.set(p, info);
}

const dialTasksByPage = new Map();
for (const d of existingDials) {
  const findBand = (p, col, yMin, yMax) => {
    const info = vfPageInfo.get(p);
    if (!info) return null;
    const xMin = col === 0 ? 40 : 290, xMax = col === 0 ? 330 : 590;
    const cands = info.list.filter((im) =>
      im.h >= 15 && im.h <= 95 && im.w >= 20 && im.w <= 95 &&
      im.x >= xMin && im.x + im.w <= xMax && im.y >= yMin && im.y + im.h <= yMax
    );
    if (!cands.length) return null;
    const fullCups = cands.filter((im) => im.h >= 38);
    const sorted = (fullCups.length ? fullCups : cands).sort((a, b) => a.y - b.y || a.x - b.x);
    const ay = sorted[0].y;
    const row = cands.filter((im) => im.y >= ay - 2 && im.y + im.h <= ay + 95);
    let minX = 999, minY = 999, maxX = -999, maxY = -999;
    for (const im of row) {
      minX = Math.min(minX, im.x); minY = Math.min(minY, im.y);
      maxX = Math.max(maxX, im.x + im.w); maxY = Math.max(maxY, im.y + im.h);
    }
    const bx1 = minX - 2, by1 = minY - 1, bx2 = maxX + 2, by2 = maxY + 1;
    const w150 = Math.ceil(bx2 * SCALE_150) - Math.floor(bx1 * SCALE_150);
    const h150 = Math.ceil(by2 * SCALE_150) - Math.floor(by1 * SCALE_150);
    return { targetPage: p, bx1, by1, bx2, by2, w150, h150 };
  };
  let band = findBand(d.page, d.col, d.yAnchor + 3, 805);
  if (!band || Math.abs(band.w150 - d.curW) > 60 || Math.abs(band.h150 - d.curH) > 60) {
    if (d.col === 0) {
      const b2 = findBand(d.page, 1, 25, 165);
      if (b2) band = b2;
    } else {
      const b2 = findBand(d.page + 1, 0, 25, 165);
      if (b2) band = b2;
    }
  }
  if (!band) continue;
  if (!dialTasksByPage.has(band.targetPage)) dialTasksByPage.set(band.targetPage, []);
  dialTasksByPage.get(band.targetPage).push({
    fname: d.fname,
    box: { x1: band.bx1, y1: band.by1, x2: band.bx2, y2: band.by2 },
  });
}

const targetPages = [...dialTasksByPage.keys()].sort((a, b) => a - b);
const BATCH_SIZE = 20;
for (let bi = 0; bi < targetPages.length; bi += BATCH_SIZE) {
  const batch = targetPages.slice(bi, bi + BATCH_SIZE);
  const vfDoc = await PDFDocument.load(fs.readFileSync(VF_PDF));
  for (const p of batch) {
    const { list: vfItems, vpHeight } = vfPageInfo.get(p);
    const vfCups = groupAndCompositeCups(vfItems, 92);
    const placements = getPdfLibImagePlacements(vfDoc, p - 1, vpHeight);
    for (const vfCup of vfCups) {
      let best = null, bestScore = -Infinity;
      for (const voCup of voCups) {
        const { rmse, corr } = scoreMatch(vfCup.thumb, voCup.thumb);
        const score = corr * 100 - rmse;
        if (corr > 0.78 && rmse < 38 && score > bestScore) { bestScore = score; best = voCup; }
      }
      if (!best) continue;
      for (const vf of vfCup.items) {
        const pd = placements.find((pl) => pl.nw === vf.rgbObj.width && pl.nh === vf.rgbObj.height && Math.abs(pl.x - vf.x) < 0.5 && Math.abs(pl.y - vf.y) < 0.5);
        if (!pd) continue;
        const u0 = (vf.x - vfCup.cupX) / vfCup.cupW;
        const v0 = (vf.y - vfCup.cupY) / vfCup.cupH;
        const u1 = (vf.x + vf.w - vfCup.cupX) / vfCup.cupW;
        const v1 = (vf.y + vf.h - vfCup.cupY) / vfCup.cupH;
        const hdSlice = orientRgb(cropRgbFraction(best, u0, v0, u1, v1), vf.flipX, vf.flipY);
        patchStream(vfDoc, pd, hdSlice);
      }
    }
  }
  const batchPdf = path.join(TMP_RENDER, `vf_dials_b${bi}.pdf`);
  fs.writeFileSync(batchPdf, await vfDoc.save());
  for (const p of batch) {
    const pngPath = path.join(TMP_RENDER, `dial_p${p}.png`);
    execSync(`gs -dNOPAUSE -dBATCH -q -sDEVICE=png16m -r300 -dFirstPage=${p} -dLastPage=${p} -sOutputFile=${pngPath} ${batchPdf}`);
    const src = PNG.sync.read(fs.readFileSync(pngPath));
    for (const t of dialTasksByPage.get(p)) {
      const x1 = Math.max(0, Math.floor(t.box.x1 * SCALE_300));
      const y1 = Math.max(0, Math.floor(t.box.y1 * SCALE_300));
      const x2 = Math.min(src.width, Math.ceil(t.box.x2 * SCALE_300));
      const y2 = Math.min(src.height, Math.ceil(t.box.y2 * SCALE_300));
      const w = Math.max(1, x2 - x1), h = Math.max(1, y2 - y1);
      const out = new PNG({ width: w, height: h });
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const si = ((y1 + y) * src.width + (x1 + x)) * 4;
          const di = (y * w + x) * 4;
          out.data[di] = src.data[si];
          out.data[di + 1] = src.data[si + 1];
          out.data[di + 2] = src.data[si + 2];
          out.data[di + 3] = 255;
        }
      }
      const outPath = path.join(OUT_ASSETS, 'dials', t.fname);
      fs.writeFileSync(outPath, PNG.sync.write(out));
      execSync(`convert "${outPath}" -strip -colors 128 "PNG8:${outPath}"`);
    }
    fs.unlinkSync(pngPath);
  }
  fs.unlinkSync(batchPdf);
}
console.log('ALL DONE!');
