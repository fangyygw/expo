import { encode83 } from './base83';
import { linearTosRGB, signPow, sRGBToLinear } from './utils';

// Match Expo's Android BlurhashEncoder. Compute the cosine basis once per
// axis and reuse the horizontal projection for every vertical component.
export function encodeBlurhash(
  pixels: Uint8Array,
  width: number,
  height: number,
  nx: number,
  ny: number
) {
  if (![nx, ny].every((n) => Number.isInteger(n) && n >= 1 && n <= 9))
    throw new RangeError('BlurHash requires 1 to 9 components per axis');
  if (width < 1 || height < 1 || pixels.length !== 4 * width * height)
    throw new RangeError('Invalid RGBA dimensions');
  const horizontal = new Float64Array(nx * height * 3);
  for (let x = 0; x < width; x++) {
    for (let i = 0; i < nx; i++) {
      const weight = Math.cos((Math.PI * i * x) / width);
      for (let y = 0; y < height; y++) {
        const offset = (y * nx + i) * 3;
        const pixel = (y * width + x) * 4;
        for (let c = 0; c < 3; c++)
          horizontal[offset + c] =
            horizontal[offset + c]! + weight * sRGBToLinear(pixels[pixel + c]!);
      }
    }
  }
  const factors: number[] = [];
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const scale = (i === 0 && j === 0 ? 1 : 2) / (width * height);
      const rgb = [0, 0, 0];
      for (let y = 0; y < height; y++) {
        const weight = scale * Math.cos((Math.PI * j * y) / height);
        for (let c = 0; c < 3; c++) rgb[c] = rgb[c]! + weight * horizontal[(y * nx + i) * 3 + c]!;
      }
      factors.push(...rgb);
    }
  }
  const dc = factors.slice(0, 3).reduce((bits, n) => bits * 256 + linearTosRGB(n), 0);
  const peak = Math.max(0, ...factors.slice(3).map(Math.abs));
  const quant = Math.max(0, Math.min(82, Math.floor(peak * 166 - 0.5)));
  const ac = (n: number) =>
    Math.max(0, Math.min(18, Math.floor(signPow((n * 166) / (quant + 1), 0.5) * 9 + 9.5)));
  let hash = encode83(nx - 1 + 9 * (ny - 1), 1) + encode83(quant, 1) + encode83(dc, 4);
  for (let i = 3; i < factors.length; i += 3)
    hash += encode83((ac(factors[i]!) * 19 + ac(factors[i + 1]!)) * 19 + ac(factors[i + 2]!), 2);
  return hash;
}
