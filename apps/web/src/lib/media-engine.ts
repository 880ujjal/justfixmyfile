import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';

export type ImageOutputFormat = 'jpeg' | 'png' | 'webp' | 'bmp' | 'ico' | 'pdf';

export interface ImageConvertOptions {
  format: ImageOutputFormat;
  quality: number; // 0.1 .. 1.0
  maxWidth?: number;
  maxHeight?: number;
  targetKB?: number;
  bgColor?: string;
}

function encodeCanvasToBmp(canvas: HTMLCanvasElement): Blob {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;
  const imgData = ctx.getImageData(0, 0, w, h).data;
  const rowStride = (w * 3 + 3) & ~3;
  const pixelArraySize = rowStride * h;
  const fileSize = 54 + pixelArraySize;
  const buf = new ArrayBuffer(fileSize);
  const view = new DataView(buf);

  view.setUint8(0, 0x42);
  view.setUint8(1, 0x4d);
  view.setUint32(2, fileSize, true);
  view.setUint32(10, 54, true);
  view.setUint32(14, 40, true);
  view.setInt32(18, w, true);
  view.setInt32(22, h, true);
  view.setUint16(26, 1, true);
  view.setUint16(28, 24, true);
  view.setUint32(34, pixelArraySize, true);

  let offset = 54;
  for (let y = h - 1; y >= 0; y--) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      view.setUint8(offset++, imgData[idx + 2]);
      view.setUint8(offset++, imgData[idx + 1]);
      view.setUint8(offset++, imgData[idx]);
    }
    while ((offset - 54) % rowStride !== 0) view.setUint8(offset++, 0);
  }
  return new Blob([buf], { type: 'image/bmp' });
}

async function encodeCanvasToIco(canvas: HTMLCanvasElement): Promise<Blob> {
  const icoCanvas = document.createElement('canvas');
  icoCanvas.width = 64;
  icoCanvas.height = 64;
  const ctx = icoCanvas.getContext('2d')!;
  ctx.drawImage(canvas, 0, 0, 64, 64);
  const pngBlob = await new Promise<Blob>((res) => icoCanvas.toBlob((b) => res(b!), 'image/png'));
  icoCanvas.width = 0;
  icoCanvas.height = 0;
  const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());

  const header = new ArrayBuffer(22);
  const dv = new DataView(header);
  dv.setUint16(0, 0, true);
  dv.setUint16(2, 1, true); // ICO type
  dv.setUint16(4, 1, true); // 1 image
  dv.setUint8(6, 64);
  dv.setUint8(7, 64);
  dv.setUint8(8, 0);
  dv.setUint8(9, 0);
  dv.setUint16(10, 1, true);
  dv.setUint16(12, 32, true);
  dv.setUint32(14, pngBytes.length, true);
  dv.setUint32(18, 22, true);

  return new Blob([header, new Uint8Array(pngBytes)], { type: 'image/x-icon' });
}

export async function convertImageFile(
  file: File,
  opts: ImageConvertOptions
): Promise<{ blob: Blob; filename: string; width: number; height: number }> {
  const url = URL.createObjectURL(file);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error(`Could not decode ${file.name} in browser.`));
    el.src = url;
  });
  URL.revokeObjectURL(url);

  let w = img.naturalWidth || img.width;
  let h = img.naturalHeight || img.height;

  if (opts.maxWidth && w > opts.maxWidth) {
    const ratio = opts.maxWidth / w;
    w = Math.round(w * ratio);
    h = Math.round(h * ratio);
  }
  if (opts.maxHeight && h > opts.maxHeight) {
    const ratio = opts.maxHeight / h;
    w = Math.round(w * ratio);
    h = Math.round(h * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, w);
  canvas.height = Math.max(1, h);
  const ctx = canvas.getContext('2d')!;
  if (opts.format === 'jpeg' || opts.format === 'bmp' || opts.format === 'pdf') {
    ctx.fillStyle = opts.bgColor || '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  const base = file.name.replace(/\.[^.]+$/, '');
  const extMap: Record<ImageOutputFormat, string> = {
    jpeg: 'jpg',
    png: 'png',
    webp: 'webp',
    bmp: 'bmp',
    ico: 'ico',
    pdf: 'pdf',
  };

  let blob: Blob;
  if (opts.format === 'bmp') {
    blob = encodeCanvasToBmp(canvas);
  } else if (opts.format === 'ico') {
    blob = await encodeCanvasToIco(canvas);
  } else if (opts.format === 'pdf') {
    const jpgBlob = await new Promise<Blob>((res) =>
      canvas.toBlob((b) => res(b!), 'image/jpeg', opts.quality)
    );
    const pdfDoc = await PDFDocument.create();
    const embedded = await pdfDoc.embedJpg(await jpgBlob.arrayBuffer());
    const p = pdfDoc.addPage([embedded.width, embedded.height]);
    p.drawImage(embedded, { x: 0, y: 0, width: embedded.width, height: embedded.height });
    blob = new Blob([new Uint8Array(await pdfDoc.save())], { type: 'application/pdf' });
  } else {
    const mime = opts.format === 'png' ? 'image/png' : opts.format === 'webp' ? 'image/webp' : 'image/jpeg';
    if (opts.targetKB && opts.targetKB > 5 && opts.format !== 'png') {
      const targetBytes = opts.targetKB * 1024;
      let lo = 0.08;
      let hi = 0.96;
      let best = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), mime, opts.quality));
      if (best.size > targetBytes) {
        for (let i = 0; i < 8; i++) {
          const mid = (lo + hi) / 2;
          const cand = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), mime, mid));
          if (cand.size <= targetBytes) {
            best = cand;
            lo = mid;
          } else {
            hi = mid;
          }
        }
      }
      blob = best;
    } else {
      blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), mime, opts.quality));
    }
  }

  canvas.width = 0;
  canvas.height = 0;

  return {
    blob,
    filename: `${base}.${extMap[opts.format]}`,
    width: w,
    height: h,
  };
}

export async function convertImageBatchZip(
  files: File[],
  opts: ImageConvertOptions
): Promise<{ blob: Blob; filename: string; count: number }> {
  if (files.length === 1) {
    const single = await convertImageFile(files[0], opts);
    return { blob: single.blob, filename: single.filename, count: 1 };
  }
  const zip = new JSZip();
  for (const f of files) {
    const res = await convertImageFile(f, opts);
    zip.file(res.filename, res.blob);
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  return { blob, filename: `justfixmyfile_${files.length}_images_${opts.format}.zip`, count: files.length };
}

export async function convertAudioToWav(
  file: File,
  startSec = 0,
  endSec?: number
): Promise<{ blob: Blob; filename: string; duration: number }> {
  const ctx = new AudioContext();
  try {
    const decoded = await ctx.decodeAudioData(await file.arrayBuffer());
    const sampleRate = decoded.sampleRate;
    const channels = decoded.numberOfChannels;
    const clampedStart = Math.max(0, Math.min(startSec, decoded.duration));
    const clampedEnd = endSec && endSec > clampedStart ? Math.min(endSec, decoded.duration) : decoded.duration;
    const startSample = Math.floor(clampedStart * sampleRate);
    const endSample = Math.floor(clampedEnd * sampleRate);
    const frameCount = Math.max(1, endSample - startSample);

    const bytesPerSample = 2;
    const blockAlign = channels * bytesPerSample;
    const dataSize = frameCount * blockAlign;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    const writeStr = (offset: number, s: string) => {
      for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, channels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, dataSize, true);

    const channelData = Array.from({ length: channels }, (_, ch) => decoded.getChannelData(ch));
    let offset = 44;
    for (let i = 0; i < frameCount; i++) {
      for (let ch = 0; ch < channels; ch++) {
        const s = Math.max(-1, Math.min(1, channelData[ch][startSample + i] || 0));
        view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
        offset += 2;
      }
    }

    const base = file.name.replace(/\.[^.]+$/, '');
    return {
      blob: new Blob([buffer], { type: 'audio/wav' }),
      filename: `${base}.wav`,
      duration: clampedEnd - clampedStart,
    };
  } finally {
    await ctx.close();
  }
}
