import { RNComponentContext } from '@rnoh/react-native-openharmony';

interface GradientPayload {
  colors?: (number | null)[];
  locations?: (number | null)[] | null;
  startPoint?: (number | null)[] | null;
  endPoint?: (number | null)[] | null;
  borderRadii?: (number | null)[] | null;
  angle?: string;
  stops?: [string, number][];
}

class LocationsParseResult {
  public valid: boolean = false;
  public values: number[] | null = null;

  constructor(valid: boolean, values: number[] | null) {
    this.valid = valid;
    this.values = values;
  }
}

class GradientPoint {
  public x: number = 0;
  public y: number = 0;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }
}

function hexByte(value: number): string {
  const clamped = Math.max(0, Math.min(255, Math.round(value)));
  const hex = clamped.toString(16);
  return hex.length < 2 ? '0' + hex : hex;
}

function formatArgb(argb: number): string {
  const u = argb >>> 0;
  const a = (u >>> 24) & 0xff;
  const r = (u >>> 16) & 0xff;
  const g = (u >>> 8) & 0xff;
  const b = u & 0xff;
  return '#' + hexByte(a) + hexByte(r) + hexByte(g) + hexByte(b);
}

function lerpArgb(c1: number, c2: number, t: number): number {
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

function clipStopsToUnitInterval(colors: number[], positions: number[]): [ResourceColor, number][] {
  const count = colors.length;
  if (count === 0) {
    return [['#00000000', 0], ['#00000000', 1]];
  }
  const firstPos = positions[0];
  const lastPos = positions[count - 1];

  if (lastPos <= 0) {
    const solid = formatArgb(colors[count - 1]);
    return [[solid, 0], [solid, 1]];
  }
  if (firstPos >= 1) {
    const solid = formatArgb(colors[0]);
    return [[solid, 0], [solid, 1]];
  }

  const stops: [ResourceColor, number][] = [];

  if (firstPos < 0) {
    let leftIndex = 0;
    while (leftIndex + 1 < count && positions[leftIndex + 1] < 0) {
      leftIndex++;
    }
    const nextPos = positions[leftIndex + 1];
    if (nextPos > 0) {
      const t = (0 - positions[leftIndex]) / (nextPos - positions[leftIndex]);
      stops.push([formatArgb(lerpArgb(colors[leftIndex], colors[leftIndex + 1], t)), 0]);
    }
  } else if (firstPos > 0) {
    stops.push([formatArgb(colors[0]), 0]);
  }

  for (let i = 0; i < count; i++) {
    const pos = positions[i];
    if (pos >= 0 && pos <= 1) {
      stops.push([formatArgb(colors[i]), pos]);
    }
  }

  if (lastPos > 1) {
    let rightIndex = count - 1;
    while (rightIndex - 1 >= 0 && positions[rightIndex - 1] > 1) {
      rightIndex--;
    }
    const prevPos = positions[rightIndex - 1];
    if (prevPos < 1) {
      const t = (1 - prevPos) / (positions[rightIndex] - prevPos);
      stops.push([formatArgb(lerpArgb(colors[rightIndex - 1], colors[rightIndex], t)), 1]);
    }
  } else if (lastPos < 1) {
    stops.push([formatArgb(colors[count - 1]), 1]);
  }

  if (stops.length < 2) {
    const solid: ResourceColor = stops.length > 0 ? stops[0][0] : formatArgb(colors[count - 1]);
    return [[solid, 0], [solid, 1]];
  }

  return stops;
}

@Component
export struct LinearGradientSurface {
  public ctx!: RNComponentContext;
  @Prop viewId: string = '';
  @Prop @Watch('update') payload: string = '{}';
  @State private angle: string = '180deg';
  @State private stops: [ResourceColor, number][] = [['#00000000', 0], ['#00000000', 1]];
  @State private borderRadiusValue: BorderRadiuses = {
    topLeft: 0,
    topRight: 0,
    bottomRight: 0,
    bottomLeft: 0,
  };

  private hasValidGradient: boolean = false;
  private validColors: number[] = [];
  private validLocations: number[] | null = null;
  private startX: number = 0.5;
  private startY: number = 0;
  private endX: number = 0.5;
  private endY: number = 1;
  private areaWidth: number = 1;
  private areaHeight: number = 1;

  aboutToAppear(): void {
    this.update();
  }

  private parseColors(raw: (number | null)[] | undefined): number[] | null {
    if (!raw || !Array.isArray(raw) || raw.length < 2) {
      return null;
    }
    const parsed: number[] = [];
    for (let i = 0; i < raw.length; i++) {
      const item = raw[i];
      if (item === null || item === undefined || typeof item !== 'number' || !Number.isFinite(item)) {
        return null;
      }
      parsed.push(item >>> 0);
    }
    return parsed;
  }

  private parseLocations(
    raw: (number | null)[] | null | undefined,
    colorCount: number
  ): LocationsParseResult {
    if (raw === undefined || raw === null) {
      return new LocationsParseResult(true, null);
    }
    if (!Array.isArray(raw) || raw.length !== colorCount) {
      return new LocationsParseResult(false, null);
    }
    const values: number[] = [];
    let prev = 0;
    for (let i = 0; i < raw.length; i++) {
      const item = raw[i];
      if (item === null || item === undefined || typeof item !== 'number' || !Number.isFinite(item)) {
        return new LocationsParseResult(false, null);
      }
      if (item < 0 || item > 1) {
        return new LocationsParseResult(false, null);
      }
      if (i > 0 && item < prev) {
        return new LocationsParseResult(false, null);
      }
      prev = item;
      values.push(item);
    }
    return new LocationsParseResult(true, values);
  }

  private parsePoint(
    raw: (number | null)[] | null | undefined,
    fallbackX: number,
    fallbackY: number
  ): GradientPoint {
    if (raw && Array.isArray(raw) && raw.length === 2) {
      const rawX = raw[0];
      const rawY = raw[1];
      if (
        rawX !== null &&
        rawX !== undefined &&
        typeof rawX === 'number' &&
        Number.isFinite(rawX) &&
        rawY !== null &&
        rawY !== undefined &&
        typeof rawY === 'number' &&
        Number.isFinite(rawY)
      ) {
        return new GradientPoint(rawX, rawY);
      }
    }
    return new GradientPoint(fallbackX, fallbackY);
  }

  private parseRadius(value: number | null | undefined): number {
    if (value !== null && value !== undefined && typeof value === 'number' && Number.isFinite(value) && value > 0) {
      return value;
    }
    return 0;
  }

  private applyBorderRadii(raw: (number | null)[] | null | undefined): void {
    if (!raw || !Array.isArray(raw) || raw.length < 4) {
      return;
    }
    const nextRadius: BorderRadiuses = {
      topLeft: this.parseRadius(raw[0]),
      topRight: this.parseRadius(raw[1]),
      bottomRight: this.parseRadius(raw[2]),
      bottomLeft: this.parseRadius(raw[3]),
    };
    this.borderRadiusValue = nextRadius;
  }

  private toDimension(value: Length): number {
    if (typeof value === 'number') {
      return Number.isFinite(value) && value > 0 ? value : 0;
    }
    if (typeof value === 'string') {
      const parsed = Number.parseFloat(value);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    }
    return 0;
  }

  private update(): void {
    let options: GradientPayload | null = null;
    try {
      options = JSON.parse(this.payload) as GradientPayload | null;
    } catch (error) {
      const err = error as Error;
      console.warn('[ExpoLinearGradient] Failed to parse payload: ' + err.message);
      return;
    }
    if (options === null || options === undefined) {
      return;
    }

    if (options.borderRadii !== undefined) {
      this.applyBorderRadii(options.borderRadii);
    }

    if (options.colors !== undefined) {
      const parsedColors = this.parseColors(options.colors);
      if (parsedColors === null) {
        return;
      }
      const parsedLocations = this.parseLocations(options.locations, parsedColors.length);
      if (!parsedLocations.valid) {
        return;
      }
      const start = this.parsePoint(options.startPoint, 0.5, 0);
      const end = this.parsePoint(options.endPoint, 0.5, 1);
      this.validColors = parsedColors;
      this.validLocations = parsedLocations.values;
      this.startX = start.x;
      this.startY = start.y;
      this.endX = end.x;
      this.endY = end.y;
      this.hasValidGradient = true;
      this.recompute();
      return;
    }

    // Legacy fallback when only angle/stops are passed directly.
    if (options.stops && Array.isArray(options.stops) && options.stops.length >= 2) {
      const validStops: [ResourceColor, number][] = [];
      for (let i = 0; i < options.stops.length; i++) {
        const entry = options.stops[i];
        if (entry && typeof entry[0] === 'string' && typeof entry[1] === 'number' && Number.isFinite(entry[1])) {
          const clamped = Math.max(0, Math.min(1, entry[1]));
          validStops.push([entry[0], clamped]);
        }
      }
      if (validStops.length >= 2) {
        this.angle = options.angle ?? '180deg';
        this.stops = validStops;
      }
    }
  }

  private recompute(): void {
    if (!this.hasValidGradient || this.validColors.length < 2) {
      return;
    }
    const width = this.areaWidth > 0 ? this.areaWidth : 1;
    const height = this.areaHeight > 0 ? this.areaHeight : 1;
    const dx = (this.endX - this.startX) * width;
    const dy = (this.endY - this.startY) * height;
    const span = Math.abs(dx) * width + Math.abs(dy) * height;
    if (span === 0) {
      const solid = formatArgb(this.validColors[this.validColors.length - 1]);
      this.angle = '180deg';
      this.stops = [[solid, 0], [solid, 1]];
      return;
    }
    const origin = (this.startX - 0.5) * width * dx + (this.startY - 0.5) * height * dy;
    const lengthSquared = dx * dx + dy * dy;
    const degrees = (Math.atan2(dx, -dy) * 180) / Math.PI;
    const nextAngle = ((degrees + 360) % 360) + 'deg';

    const count = this.validColors.length;
    const positions: number[] = [];
    for (let i = 0; i < count; i++) {
      const fraction = this.validLocations !== null ? this.validLocations[i] : i / (count - 1);
      positions.push(0.5 + (origin + lengthSquared * fraction) / span);
    }

    this.angle = nextAngle;
    this.stops = clipStopsToUnitInterval(this.validColors, positions);
  }

  build() {
    Stack() {}
      .width('100%')
      .height('100%')
      .borderRadius(this.borderRadiusValue)
      .clip(true)
      .linearGradient({ angle: this.angle, colors: this.stops })
      .hitTestBehavior(HitTestMode.None)
      .onAreaChange((_oldValue: Area, newValue: Area) => {
        const nextWidth = this.toDimension(newValue.width);
        const nextHeight = this.toDimension(newValue.height);
        if (
          nextWidth > 0 &&
          nextHeight > 0 &&
          (nextWidth !== this.areaWidth || nextHeight !== this.areaHeight)
        ) {
          this.areaWidth = nextWidth;
          this.areaHeight = nextHeight;
          this.recompute();
        }
      })
  }
}
