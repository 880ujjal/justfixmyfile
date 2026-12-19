import { PDFDocument, BlendMode, StandardFonts, degrees, rgb } from 'pdf-lib';
import JSZip from 'jszip';

export type InvertMode = 'dark' | 'print-light' | 'sepia' | 'high-contrast' | 'fast-blend';

async function loadPdfJs() {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;
  return pdfjs;
}

export function parsePageRanges(rangeStr: string, totalPages: number): number[] {
  const trimmed = rangeStr.trim();
  if (!trimmed) return Array.from({ length: totalPages }, (_, i) => i);
  const indices = new Set<number>();
  for (const part of trimmed.split(',')) {
    const seg = part.trim();
    if (!seg) continue;
    if (seg.includes('-')) {
      const [aRaw, bRaw] = seg.split('-').map((s) => parseInt(s.trim(), 10));
      if (!isNaN(aRaw) && !isNaN(bRaw)) {
        const start = Math.max(1, Math.min(aRaw, bRaw));
        const end = Math.min(totalPages, Math.max(aRaw, bRaw));
        for (let p = start; p <= end; p++) indices.add(p - 1);
      }
    } else {
      const p = parseInt(seg, 10);
      if (!isNaN(p) && p >= 1 && p <= totalPages) indices.add(p - 1);
    }
  }
  return Array.from(indices).sort((a, b) => a - b);
}

export async function getPdfPageCount(file: File): Promise<number> {
  const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
  return doc.getPageCount();
}

export async function mergePdfFiles(files: File[]): Promise<Blob> {
  const merged = await PDFDocument.create();
  for (const f of files) {
    const src = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
    const pages = await merged.copyPages(src, src.getPageIndices());
    pages.forEach((p) => merged.addPage(p));
  }
  return new Blob([new Uint8Array(await merged.save())], { type: 'application/pdf' });
}

export async function splitPdfFile(
  file: File,
  mode: 'range' | 'all-zip',
  rangeStr = ''
): Promise<{ blob: Blob; filename: string }> {
  const src = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
  const total = src.getPageCount();
  const base = file.name.replace(/\.pdf$/i, '');

  if (mode === 'all-zip') {
    const zip = new JSZip();
    for (let i = 0; i < total; i++) {
      const out = await PDFDocument.create();
      const [copied] = await out.copyPages(src, [i]);
      out.addPage(copied);
      const bytes = await out.save();
      zip.file(`${base}_page_${String(i + 1).padStart(2, '0')}.pdf`, bytes);
    }
    const blob = await zip.generateAsync({ type: 'blob' });
    return { blob, filename: `${base}_split_pages.zip` };
  }

  const chosen = parsePageRanges(rangeStr, total);
  if (!chosen.length) {
    throw new Error(`No valid pages found in range "${rangeStr}" (PDF has ${total} pages).`);
  }
  const out = await PDFDocument.create();
  const pages = await out.copyPages(src, chosen);
  pages.forEach((p) => out.addPage(p));
  const blob = new Blob([new Uint8Array(await out.save())], { type: 'application/pdf' });
  return { blob, filename: `${base}_extracted.pdf` };
}

export async function rotatePdfFile(
  file: File,
  angle: 90 | 180 | 270,
  rangeStr = ''
): Promise<Blob> {
  const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
  const total = doc.getPageCount();
  const targets = parsePageRanges(rangeStr, total);
  for (const idx of targets) {
    const page = doc.getPage(idx);
    const current = page.getRotation().angle;
    page.setRotation(degrees((current + angle) % 360));
  }
  return new Blob([new Uint8Array(await doc.save())], { type: 'application/pdf' });
}

export async function compressPdfFile(
  file: File,
  level: 'extreme' | 'recommended' | 'light',
  targetKB?: number
): Promise<Blob> {
  const pdfjs = await loadPdfJs();
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: buffer }).promise;

  const presets = {
    extreme: { dpi: 96, quality: 0.45 },
    recommended: { dpi: 130, quality: 0.65 },
    light: { dpi: 160, quality: 0.8 },
  };

  const renderAt = async (dpi: number, quality: number): Promise<Uint8Array> => {
    const outDoc = await PDFDocument.create();
    const scale = dpi / 72;
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const vp = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(vp.width));
      canvas.height = Math.max(1, Math.floor(vp.height));
      const ctx = canvas.getContext('2d', { alpha: false })!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;

      const jpgBlob = await new Promise<Blob>((res) =>
        canvas.toBlob((b) => res(b!), 'image/jpeg', quality)
      );
      canvas.width = 0;
      canvas.height = 0;

      const embedded = await outDoc.embedJpg(await jpgBlob.arrayBuffer());
      const outPage = outDoc.addPage([vp.width / scale, vp.height / scale]);
      outPage.drawImage(embedded, {
        x: 0,
        y: 0,
        width: vp.width / scale,
        height: vp.height / scale,
      });
    }
    return outDoc.save();
  };

  if (targetKB && targetKB > 15) {
    const targetBytes = targetKB * 1024;
    const attempts: [number, number][] = [
      [140, 0.72],
      [120, 0.58],
      [100, 0.46],
      [85, 0.35],
      [72, 0.25],
    ];
    let bestBytes: Uint8Array | null = null;
    for (const [dpi, q] of attempts) {
      const cand = await renderAt(dpi, q);
      bestBytes = cand;
      if (cand.length <= targetBytes) break;
    }
    return new Blob([new Uint8Array(bestBytes!)], { type: 'application/pdf' });
  }

  const { dpi, quality } = presets[level];
  const bytes = await renderAt(dpi, quality);
  return new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
}

export async function imagesToPdf(
  files: File[],
  pageSize: 'a4' | 'fit' = 'a4'
): Promise<Blob> {
  const outDoc = await PDFDocument.create();
  const A4_W = 595.28;
  const A4_H = 841.89;
  const margin = 24;

  for (const file of files) {
    const url = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = url;
    });
    URL.revokeObjectURL(url);

    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext('2d', { alpha: false })!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);

    const jpgBlob = await new Promise<Blob>((res) =>
      canvas.toBlob((b) => res(b!), 'image/jpeg', 0.92)
    );
    canvas.width = 0;
    canvas.height = 0;

    const embedded = await outDoc.embedJpg(await jpgBlob.arrayBuffer());

    if (pageSize === 'fit') {
      const p = outDoc.addPage([embedded.width, embedded.height]);
      p.drawImage(embedded, { x: 0, y: 0, width: embedded.width, height: embedded.height });
    } else {
      const landscape = embedded.width > embedded.height;
      const pw = landscape ? A4_H : A4_W;
      const ph = landscape ? A4_W : A4_H;
      const p = outDoc.addPage([pw, ph]);
      const availW = pw - margin * 2;
      const availH = ph - margin * 2;
      const scale = Math.min(availW / embedded.width, availH / embedded.height);
      const dw = embedded.width * scale;
      const dh = embedded.height * scale;
      p.drawImage(embedded, {
        x: (pw - dw) / 2,
        y: (ph - dh) / 2,
        width: dw,
        height: dh,
      });
    }
  }

  return new Blob([new Uint8Array(await outDoc.save())], { type: 'application/pdf' });
}

export async function pdfToImages(
  file: File,
  format: 'jpeg' | 'png' = 'jpeg',
  dpi = 150
): Promise<{ blob: Blob; filename: string; pageCount: number }> {
  const pdfjs = await loadPdfJs();
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const base = file.name.replace(/\.pdf$/i, '');
  const ext = format === 'png' ? 'png' : 'jpg';
  const mime = format === 'png' ? 'image/png' : 'image/jpeg';
  const scale = dpi / 72;

  if (pdf.numPages === 1) {
    const page = await pdf.getPage(1);
    const vp = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(vp.width);
    canvas.height = Math.floor(vp.height);
    const ctx = canvas.getContext('2d', { alpha: false })!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    const blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), mime, 0.92));
    canvas.width = 0;
    canvas.height = 0;
    return { blob, filename: `${base}_page_1.${ext}`, pageCount: 1 };
  }

  const zip = new JSZip();
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const vp = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(vp.width);
    canvas.height = Math.floor(vp.height);
    const ctx = canvas.getContext('2d', { alpha: false })!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    const blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), mime, 0.92));
    canvas.width = 0;
    canvas.height = 0;
    zip.file(`${base}_page_${String(i).padStart(2, '0')}.${ext}`, blob);
  }
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  return { blob: zipBlob, filename: `${base}_images.zip`, pageCount: pdf.numPages };
}

export async function watermarkPdfFile(
  file: File,
  text: string,
  opacity = 0.25
): Promise<Blob> {
  const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const label = text.trim() || 'CONFIDENTIAL';

  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    const fontSize = Math.max(24, Math.min(54, Math.round(width / 11)));
    const tw = font.widthOfTextAtSize(label, fontSize);
    page.drawText(label, {
      x: (width - tw * 0.7) / 2,
      y: height / 2 - fontSize / 2,
      size: fontSize,
      font,
      color: rgb(0.42, 0.16, 0.85),
      opacity: Math.max(0.08, Math.min(0.85, opacity)),
      rotate: degrees(35),
    });
  }
  return new Blob([new Uint8Array(await doc.save())], { type: 'application/pdf' });
}

export async function addPageNumbersToPdf(
  file: File,
  position: 'bottom-center' | 'bottom-right' = 'bottom-center'
): Promise<Blob> {
  const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const total = pages.length;

  pages.forEach((page, i) => {
    const { width } = page.getSize();
    const label = `${i + 1} / ${total}`;
    const size = 10;
    const tw = font.widthOfTextAtSize(label, size);
    const x = position === 'bottom-right' ? width - tw - 28 : (width - tw) / 2;
    page.drawText(label, {
      x,
      y: 18,
      size,
      font,
      color: rgb(0.25, 0.22, 0.35),
    });
  });
  return new Blob([new Uint8Array(await doc.save())], { type: 'application/pdf' });
}

export async function compressCertificateToPdf(
  file: File,
  maxKB = 300
): Promise<Blob> {
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  if (isPdf) {
    if (file.size <= maxKB * 1024) {
      return new Blob([new Uint8Array(await file.arrayBuffer())], { type: 'application/pdf' });
    }
    return compressPdfFile(file, 'recommended', maxKB);
  }

  // Image -> single-page A4 PDF fitted under maxKB
  const url = URL.createObjectURL(file);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = url;
  });
  URL.revokeObjectURL(url);

  const attempts: [number, number][] = [
    [1240, 0.82],
    [1050, 0.68],
    [900, 0.52],
    [760, 0.38],
  ];
  let best: Uint8Array | null = null;
  for (const [maxW, q] of attempts) {
    const scale = Math.min(1, maxW / (img.naturalWidth || img.width));
    const w = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
    const h = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { alpha: false })!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const jpgBlob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), 'image/jpeg', q));
    canvas.width = 0;
    canvas.height = 0;

    const outDoc = await PDFDocument.create();
    const embedded = await outDoc.embedJpg(await jpgBlob.arrayBuffer());
    const p = outDoc.addPage([595.28, 841.89]);
    const fitScale = Math.min((595.28 - 40) / embedded.width, (841.89 - 40) / embedded.height);
    const dw = embedded.width * fitScale;
    const dh = embedded.height * fitScale;
    p.drawImage(embedded, { x: (595.28 - dw) / 2, y: (841.89 - dh) / 2, width: dw, height: dh });
    best = await outDoc.save();
    if (best.length <= maxKB * 1024) break;
  }

  return new Blob([new Uint8Array(best!)], { type: 'application/pdf' });
}

export async function invertPdfColors(
  file: File,
  mode: InvertMode,
  dpi = 150
): Promise<Blob> {
  const buffer = await file.arrayBuffer();

  if (mode === 'fast-blend') {
    const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
    for (const page of doc.getPages()) {
      const { width, height } = page.getSize();
      page.drawRectangle({
        x: 0,
        y: 0,
        width,
        height,
        color: rgb(1, 1, 1),
        blendMode: BlendMode.Difference,
      });
    }
    return new Blob([new Uint8Array(await doc.save())], { type: 'application/pdf' });
  }

  const pdfjs = await loadPdfJs();
  const pdf = await pdfjs.getDocument({ data: buffer }).promise;
  const outDoc = await PDFDocument.create();
  const scale = dpi / 72;

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const vp = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(vp.width);
    canvas.height = Math.floor(vp.height);
    const ctx = canvas.getContext('2d', { alpha: false })!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = imgData.data;

    for (let p = 0; p < d.length; p += 4) {
      const r = d[p];
      const g = d[p + 1];
      const b = d[p + 2];
      if (mode === 'dark' || mode === 'print-light') {
        d[p] = 255 - r;
        d[p + 1] = 255 - g;
        d[p + 2] = 255 - b;
      } else if (mode === 'sepia') {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        d[p] = Math.min(255, Math.round(lum * 0.98 + 8));
        d[p + 1] = Math.min(255, Math.round(lum * 0.93 + 4));
        d[p + 2] = Math.min(255, Math.round(lum * 0.82));
      } else if (mode === 'high-contrast') {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const v = lum > 155 ? 255 : 15;
        d[p] = d[p + 1] = d[p + 2] = v;
      }
    }
    ctx.putImageData(imgData, 0, 0);

    const jpgBlob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), 'image/jpeg', 0.9));
    canvas.width = 0;
    canvas.height = 0;

    const embedded = await outDoc.embedJpg(await jpgBlob.arrayBuffer());
    const outPage = outDoc.addPage([vp.width / scale, vp.height / scale]);
    outPage.drawImage(embedded, { x: 0, y: 0, width: vp.width / scale, height: vp.height / scale });
  }

  return new Blob([new Uint8Array(await outDoc.save())], { type: 'application/pdf' });
}
