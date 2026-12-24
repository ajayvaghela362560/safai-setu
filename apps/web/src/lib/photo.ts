import { sha256Hex } from '@safai/shared/hash';
import { RULES } from '@safai/shared/rules';

/**
 * Evidence photo pipeline (TDD §11), all on the phone: quality gate
 * (brightness, sharpness), WebP at 1280 px q0.7 plus a 320 px thumbnail,
 * SHA-256 (exact reuse, BR-03) and a 64-bit dHash (near-duplicates).
 */
export type Processed = {
  orig: Blob; thumb: Blob; sha256: string; dhash: string; width: number; height: number;
  brightness: number; sharpness: number; previewUrl: string;
};

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

const toBlob = (c: HTMLCanvasElement, q: number) =>
  new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('encode'))), 'image/webp', q));

function gray(src: CanvasImageSource, w: number, h: number) {
  const c = canvas(w, h);
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(src, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data;
  const g = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) g[i] = 0.299 * d[i * 4]! + 0.587 * d[i * 4 + 1]! + 0.114 * d[i * 4 + 2]!;
  return g;
}

/** 9×8 grayscale, each bit = "left pixel brighter than right". Same as tools/gen-samples.py. */
export function dhash(src: CanvasImageSource) {
  const g = gray(src, 9, 8);
  let hex = '';
  for (let y = 0; y < 8; y++) {
    let byte = 0;
    for (let x = 0; x < 8; x++) byte = (byte << 1) | (g[y * 9 + x]! > g[y * 9 + x + 1]! ? 1 : 0);
    hex += byte.toString(16).padStart(2, '0');
  }
  return hex;
}

/** Variance of the Laplacian on a 160×120 copy: low means blurry. */
function sharpness(src: CanvasImageSource) {
  const w = 160, h = 120;
  const g = gray(src, w, h);
  let sum = 0, sq = 0, n = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const l = 4 * g[i]! - g[i - 1]! - g[i + 1]! - g[i - w]! - g[i + w]!;
      sum += l; sq += l * l; n++;
    }
  }
  const mean = sum / n;
  return sq / n - mean * mean;
}

function brightness(src: CanvasImageSource) {
  const g = gray(src, 64, 48);
  let s = 0;
  for (const v of g) s += v;
  return s / g.length;
}

export async function processImage(src: CanvasImageSource, w: number, h: number, maxPx: number = RULES.PHOTO_MAX_PX): Promise<Processed> {
  const scale = Math.min(1, maxPx / Math.max(w, h));
  const big = canvas(Math.round(w * scale), Math.round(h * scale));
  big.getContext('2d')!.drawImage(src, 0, 0, big.width, big.height);
  const ts = RULES.THUMB_PX / Math.max(big.width, big.height);
  const small = canvas(Math.round(big.width * ts), Math.round(big.height * ts));
  small.getContext('2d')!.drawImage(big, 0, 0, small.width, small.height);
  const [orig, thumb] = await Promise.all([toBlob(big, RULES.WEBP_QUALITY), toBlob(small, RULES.WEBP_QUALITY)]);
  if (orig.type !== 'image/webp') throw new Error('webp_unsupported');
  return {
    orig, thumb,
    sha256: await sha256Hex(await orig.arrayBuffer()),
    dhash: dhash(big),
    width: big.width, height: big.height,
    brightness: Math.round(brightness(big)),
    sharpness: Math.round(sharpness(big)),
    previewUrl: URL.createObjectURL(orig),
  };
}

export async function fromVideo(v: HTMLVideoElement) {
  return processImage(v, v.videoWidth, v.videoHeight);
}

export async function fromUrl(url: string) {
  const blob = await (await fetch(url, { credentials: 'same-origin' })).blob();
  const bmp = await createImageBitmap(blob);
  return processImage(bmp, bmp.width, bmp.height);
}

export function quality(p: Pick<Processed, 'brightness' | 'sharpness'>) {
  if (p.brightness < RULES.MIN_BRIGHTNESS) return 'dark' as const;
  if (p.sharpness < RULES.MIN_SHARPNESS) return 'blur' as const;
  return 'ok' as const;
}
