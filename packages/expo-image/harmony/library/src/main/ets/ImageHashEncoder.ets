import { util } from '@kit.ArkTS';

const BASE83_CHARS: string =
  '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#$%*+,-.:;=?@[]^_{|}~';

function encode83(n: number, length: number): string {
  let result: string = '';
  const floored = Math.floor(n);
  for (let i = 1; i <= length; i++) {
    const digit = Math.floor((floored / Math.pow(83, length - i)) % 83);
    result += BASE83_CHARS.charAt(digit);
  }
  return result;
}

function sRGBToLinear(value: number): number {
  const v = value / 255;
  if (v <= 0.04045) {
    return v / 12.92;
  }
  return Math.pow((v + 0.055) / 1.055, 2.4);
}

function linearTosRGB(value: number): number {
  const v = Math.max(0, Math.min(1, value));
  if (v <= 0.0031308) {
    return Math.trunc(v * 12.92 * 255 + 0.5);
  }
  return Math.trunc((1.055 * Math.pow(v, 1 / 2.4) - 0.055) * 255 + 0.5);
}

function signPow(val: number, exp: number): number {
  const sign = val < 0 ? -1 : 1;
  return sign * Math.pow(Math.abs(val), exp);
}

export function encodeBlurhash(
  pixels: Uint8Array,
  width: number,
  height: number,
  nx: number,
  ny: number
): string {
  if (!Number.isInteger(nx) || nx < 1 || nx > 9 || !Number.isInteger(ny) || ny < 1 || ny > 9) {
    throw new RangeError('BlurHash requires 1 to 9 components per axis');
  }
  if (width < 1 || height < 1 || pixels.byteLength !== 4 * width * height) {
    throw new RangeError('Invalid RGBA dimensions');
  }
  const horizontal = new Float64Array(nx * height * 3);
  for (let x = 0; x < width; x++) {
    for (let i = 0; i < nx; i++) {
      const weight = Math.cos((Math.PI * i * x) / width);
      for (let y = 0; y < height; y++) {
        const offset = (y * nx + i) * 3;
        const pixel = (y * width + x) * 4;
        horizontal[offset] += weight * sRGBToLinear(pixels[pixel]);
        horizontal[offset + 1] += weight * sRGBToLinear(pixels[pixel + 1]);
        horizontal[offset + 2] += weight * sRGBToLinear(pixels[pixel + 2]);
      }
    }
  }
  const factors: number[] = [];
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const scale = (i === 0 && j === 0 ? 1 : 2) / (width * height);
      let r = 0;
      let g = 0;
      let b = 0;
      for (let y = 0; y < height; y++) {
        const weight = scale * Math.cos((Math.PI * j * y) / height);
        const offset = (y * nx + i) * 3;
        r += weight * horizontal[offset];
        g += weight * horizontal[offset + 1];
        b += weight * horizontal[offset + 2];
      }
      factors.push(r, g, b);
    }
  }
  const dc = (linearTosRGB(factors[0]) * 256 + linearTosRGB(factors[1])) * 256 + linearTosRGB(factors[2]);
  let peak = 0;
  for (let idx = 3; idx < factors.length; idx++) {
    const absVal = Math.abs(factors[idx]);
    if (absVal > peak) {
      peak = absVal;
    }
  }
  const quant = Math.max(0, Math.min(82, Math.floor(peak * 166 - 0.5)));
  const norm = quant + 1;
  let hash = encode83(nx - 1 + 9 * (ny - 1), 1) + encode83(quant, 1) + encode83(dc, 4);
  for (let idx = 3; idx < factors.length; idx += 3) {
    const ar = Math.max(0, Math.min(18, Math.floor(signPow((factors[idx] * 166) / norm, 0.5) * 9 + 9.5)));
    const ag = Math.max(0, Math.min(18, Math.floor(signPow((factors[idx + 1] * 166) / norm, 0.5) * 9 + 9.5)));
    const ab = Math.max(0, Math.min(18, Math.floor(signPow((factors[idx + 2] * 166) / norm, 0.5) * 9 + 9.5)));
    hash += encode83((ar * 19 + ag) * 19 + ab, 2);
  }
  return hash;
}

class ThumbHashChannel {
  public dc: number;
  public ac: number[];
  public scale: number;

  constructor(dc: number, ac: number[], scale: number) {
    this.dc = dc;
    this.ac = ac;
    this.scale = scale;
  }
}

function encodeThumbChannel(
  channel: number[],
  w: number,
  h: number,
  nx: number,
  ny: number
): ThumbHashChannel {
  let dc = 0;
  const ac: number[] = [];
  let scale = 0;
  const fx: number[] = new Array<number>(w).fill(0);
  for (let cy = 0; cy < ny; cy++) {
    for (let cx = 0; cx * ny < nx * (ny - cy); cx++) {
      let f = 0;
      for (let x = 0; x < w; x++) {
        fx[x] = Math.cos((Math.PI / w) * cx * (x + 0.5));
      }
      for (let y = 0; y < h; y++) {
        const fy = Math.cos((Math.PI / h) * cy * (y + 0.5));
        const row = y * w;
        for (let x = 0; x < w; x++) {
          f += channel[row + x] * fx[x] * fy;
        }
      }
      f /= w * h;
      if (cx !== 0 || cy !== 0) {
        ac.push(f);
        const absF = Math.abs(f);
        if (absF > scale) {
          scale = absF;
        }
      } else {
        dc = f;
      }
    }
  }
  if (scale > 0) {
    for (let i = 0; i < ac.length; i++) {
      ac[i] = 0.5 + (0.5 / scale) * ac[i];
    }
  }
  return new ThumbHashChannel(dc, ac, scale);
}

export function encodeThumbhash(width: number, height: number, rgba: Uint8Array): string {
  if (width < 1 || height < 1 || width > 100 || height > 100) {
    throw new RangeError(String(width) + 'x' + String(height) + " doesn't fit in 100x100");
  }
  if (rgba.byteLength !== width * height * 4) {
    throw new RangeError('Invalid RGBA dimensions');
  }
  const pixelCount = width * height;
  let avgR = 0;
  let avgG = 0;
  let avgB = 0;
  let avgA = 0;
  for (let i = 0, j = 0; i < pixelCount; i++, j += 4) {
    const alpha = rgba[j + 3] / 255;
    avgR += (alpha / 255) * rgba[j];
    avgG += (alpha / 255) * rgba[j + 1];
    avgB += (alpha / 255) * rgba[j + 2];
    avgA += alpha;
  }
  if (avgA > 0) {
    avgR /= avgA;
    avgG /= avgA;
    avgB /= avgA;
  }

  const hasAlpha = avgA < pixelCount;
  const lLimit = hasAlpha ? 5 : 7;
  const maxDim = Math.max(width, height);
  const lx = Math.max(1, Math.round((lLimit * width) / maxDim));
  const ly = Math.max(1, Math.round((lLimit * height) / maxDim));
  const l: number[] = new Array<number>(pixelCount).fill(0);
  const p: number[] = new Array<number>(pixelCount).fill(0);
  const q: number[] = new Array<number>(pixelCount).fill(0);
  const a: number[] = new Array<number>(pixelCount).fill(0);

  for (let i = 0, j = 0; i < pixelCount; i++, j += 4) {
    const alpha = rgba[j + 3] / 255;
    const r = avgR * (1 - alpha) + (alpha / 255) * rgba[j];
    const g = avgG * (1 - alpha) + (alpha / 255) * rgba[j + 1];
    const b = avgB * (1 - alpha) + (alpha / 255) * rgba[j + 2];
    l[i] = (r + g + b) / 3;
    p[i] = (r + g) / 2 - b;
    q[i] = r - g;
    a[i] = alpha;
  }

  const lChan = encodeThumbChannel(l, width, height, Math.max(3, lx), Math.max(3, ly));
  const pChan = encodeThumbChannel(p, width, height, 3, 3);
  const qChan = encodeThumbChannel(q, width, height, 3, 3);
  const aChan = hasAlpha ? encodeThumbChannel(a, width, height, 5, 5) : null;

  const isLandscape = width > height;
  const header24 =
    Math.round(63 * lChan.dc) |
    (Math.round(31.5 + 31.5 * pChan.dc) << 6) |
    (Math.round(31.5 + 31.5 * qChan.dc) << 12) |
    (Math.round(31 * lChan.scale) << 18) |
    ((hasAlpha ? 1 : 0) << 23);
  const header16 =
    (isLandscape ? ly : lx) |
    (Math.round(63 * pChan.scale) << 3) |
    (Math.round(63 * qChan.scale) << 9) |
    ((isLandscape ? 1 : 0) << 15);
  const hash: number[] = [
    header24 & 255,
    (header24 >> 8) & 255,
    header24 >> 16,
    header16 & 255,
    header16 >> 8,
  ];
  const acStart = hasAlpha ? 6 : 5;
  let acIndex = 0;
  if (aChan !== null) {
    hash.push(Math.round(15 * aChan.dc) | (Math.round(15 * aChan.scale) << 4));
  }
  const acGroups: number[][] = aChan !== null
    ? [lChan.ac, pChan.ac, qChan.ac, aChan.ac]
    : [lChan.ac, pChan.ac, qChan.ac];
  for (let g = 0; g < acGroups.length; g++) {
    const group = acGroups[g];
    for (let i = 0; i < group.length; i++) {
      const bytePos = acStart + (acIndex >> 1);
      while (hash.length <= bytePos) {
        hash.push(0);
      }
      hash[bytePos] |= Math.round(15 * group[i]) << ((acIndex & 1) << 2);
      acIndex += 1;
    }
  }
  const out = new Uint8Array(hash.length);
  for (let i = 0; i < hash.length; i++) {
    out[i] = hash[i];
  }
  return new util.Base64Helper().encodeToStringSync(out);
}
