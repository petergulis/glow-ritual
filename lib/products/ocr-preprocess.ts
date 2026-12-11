export type NormalizedCrop = {
  /** Left edge, 0–1 of natural image width. */
  x: number;
  /** Top edge, 0–1 of natural image height. */
  y: number;
  /** Width, 0–1 of natural image width. */
  width: number;
  /** Height, 0–1 of natural image height. */
  height: number;
};

/** Default frame aimed at the lower/central label where INCI usually sits. */
export const DEFAULT_INGREDIENTS_CROP: NormalizedCrop = {
  x: 0.06,
  y: 0.28,
  width: 0.88,
  height: 0.55,
};

function clampCrop(crop: NormalizedCrop): NormalizedCrop {
  const x = Math.min(Math.max(crop.x, 0), 0.95);
  const y = Math.min(Math.max(crop.y, 0), 0.95);
  const width = Math.min(Math.max(crop.width, 0.12), 1 - x);
  const height = Math.min(Math.max(crop.height, 0.12), 1 - y);
  return { x, y, width, height };
}

export function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("image"));
    };
    image.src = url;
  });
}

/**
 * Crop to the ingredients region, upscale small text, and boost contrast.
 * Returns a PNG blob suitable for Tesseract.
 */
export async function preprocessIngredientsImage(
  source: Blob,
  crop: NormalizedCrop = DEFAULT_INGREDIENTS_CROP,
): Promise<Blob> {
  const image = await loadImageFromBlob(source);
  const region = clampCrop(crop);
  const sx = Math.round(region.x * image.naturalWidth);
  const sy = Math.round(region.y * image.naturalHeight);
  const sw = Math.max(1, Math.round(region.width * image.naturalWidth));
  const sh = Math.max(1, Math.round(region.height * image.naturalHeight));

  // Target ~1800px on the long edge so small INCI type stays readable.
  const longEdge = Math.max(sw, sh);
  const scale = longEdge < 1400 ? Math.min(2.4, 1800 / longEdge) : longEdge > 2800 ? 2800 / longEdge : 1;
  const dw = Math.max(1, Math.round(sw * scale));
  const dh = Math.max(1, Math.round(sh * scale));

  const canvas = document.createElement("canvas");
  canvas.width = dw;
  canvas.height = dh;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("canvas");

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, sx, sy, sw, sh, 0, 0, dw, dh);

  const frame = ctx.getImageData(0, 0, dw, dh);
  const data = frame.data;
  let min = 255;
  let max = 0;
  for (let i = 0; i < data.length; i += 4) {
    const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    if (gray < min) min = gray;
    if (gray > max) max = gray;
  }
  const range = Math.max(max - min, 1);
  for (let i = 0; i < data.length; i += 4) {
    const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    // Contrast stretch + mild gamma to lift faint print.
    let value = ((gray - min) / range) * 255;
    value = Math.pow(value / 255, 0.9) * 255;
    // Soft threshold bias toward ink without hard binary (hurts curved packs).
    if (value < 110) value *= 0.82;
    else if (value > 170) value = 255 - (255 - value) * 0.55;
    const out = Math.max(0, Math.min(255, value));
    data[i] = out;
    data[i + 1] = out;
    data[i + 2] = out;
  }
  ctx.putImageData(frame, 0, 0);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error("blob"));
    }, "image/png");
  });
  return blob;
}
