import JSZip from 'jszip';
import type { ExamDocSpec, ExamPreset } from '@/data/exams-registry';
import { compressCertificateToPdf } from './pdf-engine';

export interface ProcessImageOptions {
  fit?: 'cover' | 'contain' | 'stretch';
  cleanupStrength?: number; // 0..100 for signature paper whitening
  stampName?: string;
  stampDate?: string;
  slateMode?: 'none' | 'white' | 'black-slate';
  tripleStack?: boolean; // UPSC 3 vertical signatures
}

export function patchJpegDpi(uint8: Uint8Array, dpi: number): Uint8Array {
  const out = new Uint8Array(uint8);
  if (
    out[0] === 0xff &&
    out[1] === 0xd8 &&
    out[2] === 0xff &&
    out[3] === 0xe0 &&
    out[6] === 0x4a &&
    out[7] === 0x46 &&
    out[8] === 0x49 &&
    out[9] === 0x46
  ) {
    out[13] = 1;
    out[14] = (dpi >> 8) & 0xff;
    out[15] = dpi & 0xff;
    out[16] = (dpi >> 8) & 0xff;
    out[17] = dpi & 0xff;
    return out;
  }
  const app0 = new Uint8Array([
    0xff, 0xe0, 0x00, 0x10,
    0x4a, 0x46, 0x49, 0x46, 0x00,
    0x01, 0x01, 0x01,
    (dpi >> 8) & 0xff, dpi & 0xff,
    (dpi >> 8) & 0xff, dpi & 0xff,
    0x00, 0x00,
  ]);
  const combined = new Uint8Array(out.length + app0.length);
  combined.set(out.slice(0, 2), 0);
  combined.set(app0, 2);
  combined.set(out.slice(2), 2 + app0.length);
  return combined;
}

export function padJpegToMinBytes(uint8: Uint8Array, minBytes: number): Uint8Array {
  if (uint8.length >= minBytes) return uint8;
  let needed = minBytes - uint8.length;
  const chunks: Uint8Array[] = [];
  while (needed > 0) {
    const payload = Math.min(needed, 60000);
    const segLen = payload + 2;
    const seg = new Uint8Array(2 + segLen);
    seg[0] = 0xff;
    seg[1] = 0xfe;
    seg[2] = (segLen >> 8) & 0xff;
    seg[3] = segLen & 0xff;
    seg.fill(0x20, 4);
    chunks.push(seg);
    needed -= seg.length;
  }
  const totalAdd = chunks.reduce((acc, c) => acc + c.length, 0);
  const out = new Uint8Array(uint8.length + totalAdd);
  const insertPos =
    uint8.length >= 2 && uint8[uint8.length - 2] === 0xff && uint8[uint8.length - 1] === 0xd9
      ? uint8.length - 2
      : uint8.length;
  out.set(uint8.slice(0, insertPos), 0);
  let offset = insertPos;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  out.set(uint8.slice(insertPos), offset);
  return out;
}

export function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = String(e.target?.result || '');
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function renderDocImage(
  img: HTMLImageElement,
  spec: ExamDocSpec,
  opts: ProcessImageOptions = {}
): Promise<Blob> {
  const { widthPx: w, heightPx: h, minKB, maxKB, dpi } = spec;
  const fit = opts.fit || (spec.id === 'photo' || spec.id === 'postcard' ? 'cover' : 'contain');
  const clean = opts.cleanupStrength ?? (spec.id.includes('sig') || spec.id === 'declaration' ? 40 : 0);
  const slateMode = opts.slateMode || 'none';

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { alpha: false })!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const stampH = slateMode !== 'none' ? Math.max(28, Math.round(h * 0.17)) : 0;
  const drawH = h - stampH;

  if (opts.tripleStack || spec.id === 'triple_sig') {
    const slotH = Math.floor(drawH / 3);
    const pad = 10;
    for (let row = 0; row < 3; row++) {
      const scale = Math.min((w - pad * 2) / img.width, (slotH - pad) / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (w - dw) / 2, row * slotH + (slotH - dh) / 2, dw, dh);
    }
  } else if (fit === 'stretch') {
    ctx.drawImage(img, 0, 0, w, drawH);
  } else if (fit === 'contain') {
    const scale = Math.min(w / img.width, drawH / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, (w - dw) / 2, (drawH - dh) / 2, dw, dh);
  } else {
    const scale = Math.max(w / img.width, drawH / img.height);
    const sw = w / scale;
    const sh = drawH / scale;
    const sx = (img.width - sw) / 2;
    const sy = Math.max(0, (img.height - sh) * 0.28);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, drawH);
  }

  if (clean > 0) {
    const data = ctx.getImageData(0, 0, w, drawH);
    const d = data.data;
    const whiteCut = 245 - clean * 0.75;
    const factor = 1 + (clean / 100) * 1.4;
    for (let i = 0; i < d.length; i += 4) {
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      if (lum > whiteCut) {
        d[i] = d[i + 1] = d[i + 2] = 255;
      } else {
        d[i] = Math.max(0, Math.min(255, (d[i] - 128) * factor + 128 - clean * 0.35));
        d[i + 1] = Math.max(0, Math.min(255, (d[i + 1] - 128) * factor + 128 - clean * 0.35));
        d[i + 2] = Math.max(0, Math.min(255, (d[i + 2] - 128) * factor + 128 - clean * 0.35));
      }
    }
    ctx.putImageData(data, 0, 0);
  }

  if (slateMode !== 'none') {
    ctx.fillStyle = slateMode === 'black-slate' ? '#111827' : '#ffffff';
    ctx.fillRect(0, drawH, w, stampH);
    ctx.fillStyle = slateMode === 'black-slate' ? '#ffffff' : '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fs = Math.max(9, Math.min(13, Math.round(stampH * 0.34)));
    ctx.font = `700 ${fs}px Inter, sans-serif`;
    const name = (opts.stampName || '').trim().toUpperCase();
    const dop = (opts.stampDate || '').trim();
    if (name && dop) {
      ctx.fillText(name, w / 2, drawH + stampH * 0.34, w - 8);
      ctx.font = `600 ${Math.max(8, fs - 1)}px Inter, sans-serif`;
      ctx.fillText(dop, w / 2, drawH + stampH * 0.72, w - 8);
    } else {
      ctx.fillText(name || dop || 'DOP: 19-12-2026', w / 2, drawH + stampH * 0.52, w - 8);
    }
  }

  const minBytes = Math.round(minKB * 1024);
  const maxBytes = Math.round(maxKB * 1024);
  const targetBytes = Math.round((minBytes + maxBytes * 3) / 4);

  const encode = (q: number) =>
    new Promise<Uint8Array>((resolve) => {
      canvas.toBlob(async (b) => {
        const arr = new Uint8Array(await b!.arrayBuffer());
        resolve(patchJpegDpi(arr, dpi));
      }, 'image/jpeg', q);
    });

  let lo = 0.08;
  let hi = 0.98;
  let best = await encode(0.92);

  if (best.length > maxBytes) {
    for (let i = 0; i < 9; i++) {
      const mid = (lo + hi) / 2;
      const cand = await encode(mid);
      if (cand.length <= maxBytes) {
        best = cand;
        if (cand.length >= targetBytes) break;
        lo = mid;
      } else {
        hi = mid;
      }
    }
    if (best.length > maxBytes) best = await encode(0.08);
  } else if (best.length < minBytes) {
    best = await encode(0.98);
    if (best.length < minBytes) {
      best = padJpegToMinBytes(best, minBytes + 512);
    }
  }

  canvas.width = 0;
  canvas.height = 0;
  return new Blob([new Uint8Array(best)], { type: 'image/jpeg' });
}

export interface MultiExamMasterAssets {
  photo?: HTMLImageElement;
  postcard?: HTMLImageElement;
  signature?: HTMLImageElement;
  thumb?: HTMLImageElement;
  declaration?: HTMLImageElement;
  certificateFile?: File;
}

export async function buildMultiExamPacketZip(
  exams: ExamPreset[],
  masterAssets: MultiExamMasterAssets,
  opts: ProcessImageOptions = {}
): Promise<{ blob: Blob; fileCount: number }> {
  const zip = new JSZip();
  let fileCount = 0;

  for (const exam of exams) {
    const folder = zip.folder(exam.shortName.replace(/[^a-z0-9_-]/gi, '_'))!;
    for (const doc of exam.docs) {
      if (doc.format === 'pdf') {
        if (!masterAssets.certificateFile) continue;
        const pdfBlob = await compressCertificateToPdf(masterAssets.certificateFile, doc.maxKB);
        folder.file(doc.filename, pdfBlob);
        fileCount++;
        continue;
      }

      const src =
        doc.id === 'photo'
          ? masterAssets.photo
          : doc.id === 'postcard'
          ? masterAssets.postcard || masterAssets.photo
          : doc.id === 'signature' || doc.id === 'triple_sig'
          ? masterAssets.signature
          : doc.id === 'thumb'
          ? masterAssets.thumb
          : masterAssets.declaration;

      if (!src) continue;
      const blob = await renderDocImage(src, doc, {
        ...opts,
        slateMode:
          (doc.id === 'photo' || doc.id === 'postcard') && (opts.stampName || opts.stampDate)
            ? opts.slateMode && opts.slateMode !== 'none'
              ? opts.slateMode
              : doc.slateMode || 'white'
            : 'none',
        tripleStack: doc.id === 'triple_sig',
      });
      folder.file(doc.filename, blob);
      fileCount++;
    }
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  return { blob, fileCount };
}
