import { PDFDocument, BlendMode, rgb } from 'pdf-lib';

export type InvertMode = 'dark' | 'print-light' | 'sepia' | 'high-contrast' | 'fast-blend';

export async function invertPdfColors(
  file: File,
  mode: InvertMode,
  dpi = 150
): Promise<Blob> {
  const buffer = await file.arrayBuffer();

  // Fast blend-layer mode: preserves selectable vector text with zero re-rendering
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

  // Pixel-perfect Canvas mode via pdfjs-dist
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;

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

export async function mergePdfFiles(files: File[]): Promise<Blob> {
  const merged = await PDFDocument.create();
  for (const f of files) {
    const src = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
    const pages = await merged.copyPages(src, src.getPageIndices());
    pages.forEach((p) => merged.addPage(p));
  }
  return new Blob([new Uint8Array(await merged.save())], { type: 'application/pdf' });
}
