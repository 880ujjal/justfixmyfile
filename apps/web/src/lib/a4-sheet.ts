'use client';

/**
 * Builds a print-ready 300 DPI A4 sheet (2480×3508 px) tiled with 8 standard Indian
 * 3.5×4.5 cm (413×531 px) passport photos + subtle dashed scissor cut-guides.
 * 100% client-side HTML5 Canvas — print at any shop for ₹10 instead of ₹100 studio prints.
 */
export async function generateA4PassportSheet(photo: HTMLImageElement): Promise<Blob> {
  const A4_W = 2480;
  const A4_H = 3508;
  const PHOTO_W = 413; // 3.5 cm at 300 DPI
  const PHOTO_H = 531; // 4.5 cm at 300 DPI
  const COLS = 4;
  const ROWS = 2;
  const GAP = 70;

  const canvas = document.createElement('canvas');
  canvas.width = A4_W;
  canvas.height = A4_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, A4_W, A4_H);

  const gridW = COLS * PHOTO_W + (COLS - 1) * GAP;
  const startX = Math.floor((A4_W - gridW) / 2);
  const startY = 180;

  // Center-crop ratio to 3.5:4.5
  const targetRatio = PHOTO_W / PHOTO_H;
  const srcRatio = photo.naturalWidth / photo.naturalHeight;
  let sx = 0, sy = 0, sw = photo.naturalWidth, sh = photo.naturalHeight;
  if (srcRatio > targetRatio) {
    sw = photo.naturalHeight * targetRatio;
    sx = (photo.naturalWidth - sw) / 2;
  } else {
    sh = photo.naturalWidth / targetRatio;
    sy = (photo.naturalHeight - sh) / 2;
  }

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = startX + c * (PHOTO_W + GAP);
      const y = startY + r * (PHOTO_H + GAP);
      ctx.drawImage(photo, sx, sy, sw, sh, x, y, PHOTO_W, PHOTO_H);
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.strokeRect(x - 2, y - 2, PHOTO_W + 4, PHOTO_H + 4);
    }
  }

  ctx.setLineDash([]);
  ctx.fillStyle = '#64748B';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    'JustFixMyFile · 8× Passport Sheet (3.5 × 4.5 cm @ 300 DPI) — Print at 100% Scale (No Fit-to-Page)',
    A4_W / 2,
    startY + ROWS * (PHOTO_H + GAP) + 60
  );

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to encode A4 sheet'))),
      'image/jpeg',
      0.94
    );
  });
}
