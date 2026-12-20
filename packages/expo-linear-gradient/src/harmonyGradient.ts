import type { NativeLinearGradientPoint } from './NativeLinearGradient.types';

export type HarmonyGradientStop = [color: string, position: number];
export type HarmonyBorderRadii = [
  topLeft: number,
  topRight: number,
  bottomRight: number,
  bottomLeft: number,
];

export type HarmonyBorderRadiusStyle = {
  borderRadius?: unknown;
  borderTopLeftRadius?: unknown;
  borderTopRightRadius?: unknown;
  borderBottomRightRadius?: unknown;
  borderBottomLeftRadius?: unknown;
  borderTopStartRadius?: unknown;
  borderTopEndRadius?: unknown;
  borderBottomStartRadius?: unknown;
  borderBottomEndRadius?: unknown;
  borderStartStartRadius?: unknown;
  borderStartEndRadius?: unknown;
  borderEndStartRadius?: unknown;
  borderEndEndRadius?: unknown;
};

// ArkUI's gradient line is centered on the view and spans the projections
// of its corners. Expo instead specifies two endpoints in view coordinates.
export function gradientGeometry(
  width: number,
  height: number,
  start: NativeLinearGradientPoint,
  end: NativeLinearGradientPoint
) {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0 ||
    !Number.isFinite(start[0]) ||
    !Number.isFinite(start[1]) ||
    !Number.isFinite(end[0]) ||
    !Number.isFinite(end[1])
  ) {
    return null;
  }
  const dx = (end[0] - start[0]) * width;
  const dy = (end[1] - start[1]) * height;
  const span = Math.abs(dx) * width + Math.abs(dy) * height;
  if (span === 0) return null;
  const origin = (start[0] - 0.5) * width * dx + (start[1] - 0.5) * height * dy;
  const lengthSquared = dx * dx + dy * dy;
  const degrees = (Math.atan2(dx, -dy) * 180) / Math.PI;
  return {
    direction: ((degrees + 360) % 360) + 'deg',
    position: (location: number) => 0.5 + (origin + lengthSquared * location) / span,
  };
}

function hexByte(value: number): string {
  const clamped = Math.max(0, Math.min(255, Math.round(value)));
  const hex = clamped.toString(16);
  return hex.length < 2 ? '0' + hex : hex;
}

export function formatArgb(argb: number): string {
  const u = argb >>> 0;
  const a = (u >>> 24) & 0xff;
  const r = (u >>> 16) & 0xff;
  const g = (u >>> 8) & 0xff;
  const b = u & 0xff;
  return '#' + hexByte(a) + hexByte(r) + hexByte(g) + hexByte(b);
}

export function lerpArgb(c1: number, c2: number, t: number): number {
  const u1 = c1 >>> 0;
  const u2 = c2 >>> 0;
  const a1 = ((u1 >>> 24) & 0xff) / 255;
  const r1 = (u1 >>> 16) & 0xff;
  const g1 = (u1 >>> 8) & 0xff;
  const b1 = u1 & 0xff;

  const a2 = ((u2 >>> 24) & 0xff) / 255;
  const r2 = (u2 >>> 16) & 0xff;
  const g2 = (u2 >>> 8) & 0xff;
  const b2 = u2 & 0xff;

  const inv = 1 - t;
  const a = a1 * inv + a2 * t;
  if (a <= 0) {
    return 0;
  }
  const r = Math.max(0, Math.min(255, Math.round((r1 * a1 * inv + r2 * a2 * t) / a)));
  const g = Math.max(0, Math.min(255, Math.round((g1 * a1 * inv + g2 * a2 * t) / a)));
  const b = Math.max(0, Math.min(255, Math.round((b1 * a1 * inv + b2 * a2 * t) / a)));
  const aByte = Math.max(0, Math.min(255, Math.round(a * 255)));
  return ((aByte << 24) | (r << 16) | (g << 8) | b) >>> 0;
}

export function validateHarmonyLocations(
  locations: readonly number[] | null | undefined,
  colorCount: number
): { valid: boolean; values: number[] | null } {
  if (locations === undefined || locations === null) {
    return { valid: true, values: null };
  }
  if (!Array.isArray(locations) || locations.length !== colorCount) {
    return { valid: false, values: null };
  }
  const values: number[] = [];
  let prev = 0;
  for (let i = 0; i < locations.length; i++) {
    const loc = locations[i];
    if (typeof loc !== 'number' || !Number.isFinite(loc) || loc < 0 || loc > 1) {
      return { valid: false, values: null };
    }
    if (i > 0 && loc < prev) {
      return { valid: false, values: null };
    }
    prev = loc;
    values.push(loc);
  }
  return { valid: true, values };
}

/**
 * Clips projected stop positions onto ArkUI's [0, 1] gradient range by
 * linearly interpolating boundary colors at 0 and 1 when start/end extend
 * outside the view bounds, and explicitly clamping edge colors when stops
 * do not span [0, 1].
 */
export function clipHarmonyGradientStops(
  colors: readonly number[],
  positions: readonly number[]
): HarmonyGradientStop[] {
  const count = colors.length;
  if (count === 0) {
    return [
      ['#00000000', 0],
      ['#00000000', 1],
    ];
  }
  const firstPos = positions[0]!;
  const lastPos = positions[count - 1]!;

  if (lastPos <= 0) {
    const solid = formatArgb(colors[count - 1]!);
    return [
      [solid, 0],
      [solid, 1],
    ];
  }
  if (firstPos >= 1) {
    const solid = formatArgb(colors[0]!);
    return [
      [solid, 0],
      [solid, 1],
    ];
  }

  const stops: HarmonyGradientStop[] = [];

  if (firstPos < 0) {
    let leftIndex = 0;
    while (leftIndex + 1 < count && positions[leftIndex + 1]! < 0) {
      leftIndex++;
    }
    const nextPos = positions[leftIndex + 1]!;
    if (nextPos > 0) {
      const t = (0 - positions[leftIndex]!) / (nextPos - positions[leftIndex]!);
      stops.push([formatArgb(lerpArgb(colors[leftIndex]!, colors[leftIndex + 1]!, t)), 0]);
    }
  } else if (firstPos > 0) {
    stops.push([formatArgb(colors[0]!), 0]);
  }

  for (let i = 0; i < count; i++) {
    const pos = positions[i]!;
    if (pos >= 0 && pos <= 1) {
      stops.push([formatArgb(colors[i]!), pos]);
    }
  }

  if (lastPos > 1) {
    let rightIndex = count - 1;
    while (rightIndex - 1 >= 0 && positions[rightIndex - 1]! > 1) {
      rightIndex--;
    }
    const prevPos = positions[rightIndex - 1]!;
    if (prevPos < 1) {
      const t = (1 - prevPos) / (positions[rightIndex]! - prevPos);
      stops.push([formatArgb(lerpArgb(colors[rightIndex - 1]!, colors[rightIndex]!, t)), 1]);
    }
  } else if (lastPos < 1) {
    stops.push([formatArgb(colors[count - 1]!), 1]);
  }

  if (stops.length < 2) {
    const solid = stops[0]?.[0] ?? formatArgb(colors[count - 1]!);
    return [
      [solid, 0],
      [solid, 1],
    ];
  }

  return stops;
}

export function resolveHarmonyGradient(
  width: number,
  height: number,
  colors: readonly number[],
  locations: readonly number[] | null | undefined,
  start?: NativeLinearGradientPoint | null,
  end?: NativeLinearGradientPoint | null
): { angle: string; stops: HarmonyGradientStop[] } | null {
  if (!Array.isArray(colors) || colors.length < 2) {
    return null;
  }
  const checkedLocations = validateHarmonyLocations(locations, colors.length);
  if (!checkedLocations.valid) {
    return null;
  }
  const startPoint: NativeLinearGradientPoint =
    Array.isArray(start) &&
    start.length === 2 &&
    Number.isFinite(start[0]) &&
    Number.isFinite(start[1])
      ? start
      : [0.5, 0];
  const endPoint: NativeLinearGradientPoint =
    Array.isArray(end) && end.length === 2 && Number.isFinite(end[0]) && Number.isFinite(end[1])
      ? end
      : [0.5, 1];

  const geometry = gradientGeometry(width, height, startPoint, endPoint);
  if (!geometry) {
    const solid = formatArgb(colors[colors.length - 1]!);
    return {
      angle: '180deg',
      stops: [
        [solid, 0],
        [solid, 1],
      ],
    };
  }

  const count = colors.length;
  const positions: number[] = [];
  for (let i = 0; i < count; i++) {
    const fraction =
      checkedLocations.values !== null ? checkedLocations.values[i]! : i / (count - 1);
    positions.push(geometry.position(fraction));
  }
  return {
    angle: geometry.direction,
    stops: clipHarmonyGradientStops(colors, positions),
  };
}

function toNonNegativeRadius(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;
}

export function extractHarmonyBorderRadii(
  flat: HarmonyBorderRadiusStyle | null | undefined,
  isRTL: boolean = false
): HarmonyBorderRadii {
  if (!flat) {
    return [0, 0, 0, 0];
  }
  const base = toNonNegativeRadius(flat.borderRadius);
  const topLeft = toNonNegativeRadius(
    flat.borderTopLeftRadius ??
      (isRTL
        ? (flat.borderTopEndRadius ?? flat.borderStartEndRadius)
        : (flat.borderTopStartRadius ?? flat.borderStartStartRadius)) ??
      base
  );
  const topRight = toNonNegativeRadius(
    flat.borderTopRightRadius ??
      (isRTL
        ? (flat.borderTopStartRadius ?? flat.borderStartStartRadius)
        : (flat.borderTopEndRadius ?? flat.borderStartEndRadius)) ??
      base
  );
  const bottomRight = toNonNegativeRadius(
    flat.borderBottomRightRadius ??
      (isRTL
        ? (flat.borderBottomStartRadius ?? flat.borderEndStartRadius)
        : (flat.borderBottomEndRadius ?? flat.borderEndEndRadius)) ??
      base
  );
  const bottomLeft = toNonNegativeRadius(
    flat.borderBottomLeftRadius ??
      (isRTL
        ? (flat.borderBottomEndRadius ?? flat.borderEndEndRadius)
        : (flat.borderBottomStartRadius ?? flat.borderEndStartRadius)) ??
      base
  );
  return [topLeft, topRight, bottomRight, bottomLeft];
}
