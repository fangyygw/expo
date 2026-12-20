import { RNComponentContext } from '@rnoh/react-native-openharmony';

interface GlassEffectConfig {
  style?: string;
  animate?: boolean;
  animationDuration?: number;
}

interface GlassPayload {
  glassEffectStyle?: string | GlassEffectConfig | null;
  tintColor?: string | null;
  colorScheme?: string | null;
  isInteractive?: boolean | null;
}

interface GlassPreset {
  radius: number;
  saturation: number;
  brightness: number;
}

const DEFAULT_GLASS_TINT_ALPHA: number = 0.32;
const DEFAULT_ANIMATION_DURATION_MS: number = 1000;

function clamp(value: number, min: number, max: number): number {
  if (value < min) {
    return min;
  }
  if (value > max) {
    return max;
  }
  return value;
}

function isHexDigit(ch: string): boolean {
  const code = ch.charCodeAt(0);
  const isDigit = code >= 48 && code <= 57;
  const isUpper = code >= 65 && code <= 70;
  const isLower = code >= 97 && code <= 102;
  return isDigit || isUpper || isLower;
}

function formatRgba(r: number, g: number, b: number, a: number): string {
  const rr = Math.round(clamp(r, 0, 255));
  const gg = Math.round(clamp(g, 0, 255));
  const bb = Math.round(clamp(b, 0, 255));
  const aa = Number(clamp(a, 0, 1).toFixed(3));
  return 'rgba(' + rr.toString() + ', ' + gg.toString() + ', ' + bb.toString() + ', ' + aa.toString() + ')';
}

function parseHexTint(raw: string): ResourceColor | null {
  const hex = raw.substring(1);
  if (hex.length !== 3 && hex.length !== 4 && hex.length !== 6 && hex.length !== 8) {
    return null;
  }
  for (let i = 0; i < hex.length; i++) {
    if (!isHexDigit(hex.charAt(i))) {
      return null;
    }
  }
  if (hex.length === 3 || hex.length === 4) {
    const r = Number.parseInt(hex.charAt(0) + hex.charAt(0), 16);
    const g = Number.parseInt(hex.charAt(1) + hex.charAt(1), 16);
    const b = Number.parseInt(hex.charAt(2) + hex.charAt(2), 16);
    const a = hex.length === 4
      ? Number.parseInt(hex.charAt(3) + hex.charAt(3), 16) / 255
      : DEFAULT_GLASS_TINT_ALPHA;
    return formatRgba(r, g, b, a);
  }
  const r = Number.parseInt(hex.substring(0, 2), 16);
  const g = Number.parseInt(hex.substring(2, 4), 16);
  const b = Number.parseInt(hex.substring(4, 6), 16);
  const a = hex.length === 8
    ? Number.parseInt(hex.substring(6, 8), 16) / 255
    : DEFAULT_GLASS_TINT_ALPHA;
  return formatRgba(r, g, b, a);
}

function parseRgbTint(raw: string, hasAlpha: boolean): ResourceColor | null {
  const openIdx = raw.indexOf('(');
  const closeIdx = raw.lastIndexOf(')');
  if (openIdx < 0 || closeIdx !== raw.length - 1) {
    return null;
  }
  const inner = raw.substring(openIdx + 1, closeIdx);
  const parts = inner.split(',').map((item: string) => item.trim());
  if ((hasAlpha && parts.length !== 4) || (!hasAlpha && parts.length !== 3)) {
    return null;
  }
  const r = Number.parseFloat(parts[0]);
  const g = Number.parseFloat(parts[1]);
  const b = Number.parseFloat(parts[2]);
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) {
    return null;
  }
  let a = DEFAULT_GLASS_TINT_ALPHA;
  if (hasAlpha) {
    const parsedAlpha = Number.parseFloat(parts[3]);
    if (!Number.isFinite(parsedAlpha)) {
      return null;
    }
    a = parsedAlpha;
  }
  return formatRgba(r, g, b, a);
}

function hueToRgb(p: number, q: number, tInput: number): number {
  let t = tInput;
  if (t < 0) {
    t += 1;
  }
  if (t > 1) {
    t -= 1;
  }
  if (t < 1 / 6) {
    return p + (q - p) * 6 * t;
  }
  if (t < 1 / 2) {
    return q;
  }
  if (t < 2 / 3) {
    return p + (q - p) * (2 / 3 - t) * 6;
  }
  return p;
}

function parseHslTint(raw: string, hasAlpha: boolean): ResourceColor | null {
  const openIdx = raw.indexOf('(');
  const closeIdx = raw.lastIndexOf(')');
  if (openIdx < 0 || closeIdx !== raw.length - 1) {
    return null;
  }
  const inner = raw.substring(openIdx + 1, closeIdx);
  const parts = inner.split(',').map((item: string) => item.trim());
  if ((hasAlpha && parts.length !== 4) || (!hasAlpha && parts.length !== 3)) {
    return null;
  }
  if (!parts[1].endsWith('%') || !parts[2].endsWith('%')) {
    return null;
  }
  const hRaw = Number.parseFloat(parts[0]);
  const sRaw = Number.parseFloat(parts[1].substring(0, parts[1].length - 1));
  const lRaw = Number.parseFloat(parts[2].substring(0, parts[2].length - 1));
  if (!Number.isFinite(hRaw) || !Number.isFinite(sRaw) || !Number.isFinite(lRaw)) {
    return null;
  }
  let a = DEFAULT_GLASS_TINT_ALPHA;
  if (hasAlpha) {
    const parsedAlpha = Number.parseFloat(parts[3]);
    if (!Number.isFinite(parsedAlpha)) {
      return null;
    }
    a = parsedAlpha;
  }
  const h = (((hRaw % 360) + 360) % 360) / 360;
  const s = clamp(sRaw, 0, 100) / 100;
  const l = clamp(lRaw, 0, 100) / 100;

  let r: number = l;
  let g: number = l;
  let b: number = l;
  if (s !== 0) {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hueToRgb(p, q, h + 1 / 3);
    g = hueToRgb(p, q, h);
    b = hueToRgb(p, q, h - 1 / 3);
  }
  return formatRgba(r * 255, g * 255, b * 255, a);
}

function normalizeTint(raw: string | null | undefined): ResourceColor {
  if (raw === undefined || raw === null) {
    return Color.Transparent;
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return Color.Transparent;
  }
  const lower = trimmed.toLowerCase();
  let parsed: ResourceColor | null = null;
  if (lower.startsWith('#')) {
    parsed = parseHexTint(lower);
  } else if (lower.startsWith('rgba(')) {
    parsed = parseRgbTint(lower, true);
  } else if (lower.startsWith('rgb(')) {
    parsed = parseRgbTint(lower, false);
  } else if (lower.startsWith('hsla(')) {
    parsed = parseHslTint(lower, true);
  } else if (lower.startsWith('hsl(')) {
    parsed = parseHslTint(lower, false);
  }
  if (parsed === null) {
    console.warn('[ExpoGlassEffect] Ignoring unsupported tintColor: ' + trimmed);
    return Color.Transparent;
  }
  return parsed;
}

function resolveGlassPreset(style: string, colorScheme: string): GlassPreset {
  if (style === 'none') {
    const nonePreset: GlassPreset = {
      radius: 0,
      saturation: 1.0,
      brightness: 1.0,
    };
    return nonePreset;
  }
  let radius: number = 40;
  let saturation: number = 1.5;
  let brightness: number = 1.0;
  if (style === 'clear') {
    radius = 16;
    saturation = 1.2;
    brightness = 1.05;
  }
  if (colorScheme === 'light') {
    brightness += 0.1;
  } else if (colorScheme === 'dark') {
    brightness -= 0.1;
  }
  const preset: GlassPreset = {
    radius: radius,
    saturation: saturation,
    brightness: Math.max(0, brightness),
  };
  return preset;
}

@Component
export struct GlassSurface {
  public ctx!: RNComponentContext;
  @Prop viewId: string = '';
  @Prop @Watch('update') payload: string = '{}';
  @State private effectRadius: number = 40;
  @State private effectSaturation: number = 1.5;
  @State private effectBrightness: number = 1.0;
  @State private effectColor: ResourceColor = Color.Transparent;
  private initialized: boolean = false;

  aboutToAppear(): void {
    this.update();
    this.initialized = true;
  }

  private applyEffect(preset: GlassPreset, tint: ResourceColor): void {
    this.effectRadius = preset.radius;
    this.effectSaturation = preset.saturation;
    this.effectBrightness = preset.brightness;
    this.effectColor = tint;
  }

  private update(): void {
    let options: GlassPayload = {};
    try {
      const parsed = JSON.parse(this.payload) as GlassPayload | null;
      if (parsed !== null && parsed !== undefined) {
        options = parsed;
      }
    } catch (error) {
      const err = error as Error;
      console.warn('[ExpoGlassEffect] Failed to parse GlassSurface payload: ' + err.message);
      return;
    }

    let styleName: string = 'regular';
    let animate: boolean = false;
    let durationMs: number = DEFAULT_ANIMATION_DURATION_MS;

    const rawStyle = options.glassEffectStyle;
    if (typeof rawStyle === 'string') {
      if (rawStyle === 'clear' || rawStyle === 'none' || rawStyle === 'regular') {
        styleName = rawStyle;
      }
    } else if (rawStyle !== undefined && rawStyle !== null) {
      const config = rawStyle as GlassEffectConfig;
      if (config.style === 'clear' || config.style === 'none' || config.style === 'regular') {
        styleName = config.style;
      }
      animate = config.animate === true;
      const rawDuration = config.animationDuration;
      if (typeof rawDuration === 'number' && Number.isFinite(rawDuration) && rawDuration >= 0) {
        durationMs = Math.round(rawDuration * 1000);
      }
    }

    const scheme = options.colorScheme === 'light' || options.colorScheme === 'dark'
      ? options.colorScheme
      : 'auto';
    const preset = resolveGlassPreset(styleName, scheme);
    const tint: ResourceColor = styleName === 'none'
      ? Color.Transparent
      : normalizeTint(options.tintColor);

    if (this.initialized && animate) {
      try {
        const animParam: AnimateParam = {
          duration: durationMs,
          curve: Curve.EaseInOut,
        };
        this.getUIContext().animateTo(animParam, () => {
          this.applyEffect(preset, tint);
        });
        return;
      } catch (error) {
        const err = error as Error;
        console.warn('[ExpoGlassEffect] animateTo fallback: ' + err.message);
      }
    }
    this.applyEffect(preset, tint);
  }

  private createBackgroundEffect(): BackgroundEffectOptions {
    const effectOptions: BackgroundEffectOptions = {
      radius: this.effectRadius,
      saturation: this.effectSaturation,
      brightness: this.effectBrightness,
      color: this.effectColor,
      policy: BlurStyleActivePolicy.ALWAYS_ACTIVE,
    };
    return effectOptions;
  }

  build() {
    Stack() {}
      .width('100%')
      .height('100%')
      .backgroundEffect(this.createBackgroundEffect())
      .hitTestBehavior(HitTestMode.None)
  }
}
