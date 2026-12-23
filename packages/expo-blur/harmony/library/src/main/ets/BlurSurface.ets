import { common, ConfigurationConstant } from '@kit.AbilityKit';
import { RNComponentContext } from '@rnoh/react-native-openharmony';

// Align HarmonyOS background blur radius (0~25) with Android (intensity / 4 <= 25),
// Web (intensity * 0.2 <= 20px), and iOS UIBlurEffect (~20pt) without diluting tint opacity.
const BASE_MAX_BLUR_RADIUS: number = 25;

interface BlurPropsPayload {
  intensity?: number | null;
  tint?: string | null;
  blurMethod?: string | null;
  blurReductionFactor?: number | null;
  blurTargetId?: number | null;
}

class TintEffectSpec {
  public rgbHex: string;
  public maxAlpha: number;
  public radiusScale: number;

  constructor(rgbHex: string, maxAlpha: number, radiusScale: number) {
    this.rgbHex = rgbHex;
    this.maxAlpha = maxAlpha;
    this.radiusScale = radiusScale;
  }
}

function resolveTintEffect(tint: string, isDark: boolean): TintEffectSpec {
  switch (tint) {
    case 'extraLight':
      return new TintEffectSpec('f9f9f9', 0.68, 0.85);
    case 'systemUltraThinMaterialLight':
      return new TintEffectSpec('f9f9f9', 0.55, 0.85);
    case 'systemUltraThinMaterialDark':
      return new TintEffectSpec('252525', 0.55, 0.85);
    case 'systemUltraThinMaterial':
      return isDark
        ? new TintEffectSpec('252525', 0.55, 0.85)
        : new TintEffectSpec('bfbfbf', 0.44, 0.85);

    case 'light':
      return new TintEffectSpec('f9f9f9', 0.78, 0.92);
    case 'systemThinMaterialLight':
      return new TintEffectSpec('c7c7c7', 0.78, 0.92);
    case 'systemThinMaterialDark':
      return new TintEffectSpec('252525', 0.70, 0.92);
    case 'systemThinMaterial':
      return isDark
        ? new TintEffectSpec('252525', 0.70, 0.92)
        : new TintEffectSpec('c7c7c7', 0.68, 0.92);

    case 'default':
      return isDark
        ? new TintEffectSpec('191919', 0.44, 1.0)
        : new TintEffectSpec('ffffff', 0.36, 1.0);
    case 'regular':
      return isDark
        ? new TintEffectSpec('191919', 0.74, 1.0)
        : new TintEffectSpec('b3b3b3', 0.82, 1.0);
    case 'systemMaterial':
      return isDark
        ? new TintEffectSpec('191919', 0.74, 1.0)
        : new TintEffectSpec('f9f9f9', 0.78, 1.0);
    case 'systemMaterialLight':
      return new TintEffectSpec('f9f9f9', 0.78, 1.0);
    case 'dark':
    case 'systemMaterialDark':
      return new TintEffectSpec('191919', 0.74, 1.0);

    case 'systemThickMaterialLight':
      return new TintEffectSpec('f9f9f9', 0.86, 1.1);
    case 'systemThickMaterialDark':
      return new TintEffectSpec('252525', 0.90, 1.1);
    case 'systemThickMaterial':
      return isDark
        ? new TintEffectSpec('252525', 0.90, 1.1)
        : new TintEffectSpec('999999', 0.88, 1.1);

    case 'prominent':
    case 'systemChromeMaterial':
      return isDark
        ? new TintEffectSpec('000000', 0.75, 1.2)
        : new TintEffectSpec('ffffff', 0.75, 1.2);
    case 'systemChromeMaterialLight':
      return new TintEffectSpec('ffffff', 0.92, 1.2);
    case 'systemChromeMaterialDark':
      return new TintEffectSpec('000000', 0.75, 1.2);

    default:
      return isDark
        ? new TintEffectSpec('191919', 0.44, 1.0)
        : new TintEffectSpec('ffffff', 0.36, 1.0);
  }
}

function toHexByte(value: number): string {
  const clamped = Math.max(0, Math.min(255, Math.round(value)));
  const hex = clamped.toString(16).toLowerCase();
  return hex.length < 2 ? '0' + hex : hex;
}

function formatOverlayColor(rgbHex: string, alpha: number): string {
  return '#' + toHexByte(alpha * 255) + rgbHex;
}

@Component
export struct BlurSurface {
  public ctx!: RNComponentContext;
  @Prop viewId: string = '';
  @Prop @Watch('update') payload: string = '{}';
  @State private blurRadius: number = 0.5 * BASE_MAX_BLUR_RADIUS;
  @State private blurSaturation: number = 1.4;
  @State private overlayColor: string = '#2effffff';
  private validIntensity: number = 50;
  private currentTint: string = 'default';

  aboutToAppear(): void {
    this.update();
  }

  private isDarkTheme(): boolean {
    try {
      const hostContext = this.getUIContext().getHostContext() as common.UIAbilityContext | undefined;
      if (hostContext === undefined || hostContext.config === undefined) {
        return false;
      }
      return hostContext.config.colorMode === ConfigurationConstant.ColorMode.COLOR_MODE_DARK;
    } catch (_error) {
      return false;
    }
  }

  private update(): void {
    let options: BlurPropsPayload = {};
    try {
      const parsed = JSON.parse(this.payload) as BlurPropsPayload | null;
      if (parsed !== null && parsed !== undefined) {
        options = parsed;
      }
    } catch (error) {
      const err = error as Error;
      console.warn('[ExpoBlur] Failed to parse BlurSurface payload: ' + err.message);
      return;
    }

    if (options.intensity !== undefined) {
      if (
        options.intensity === null ||
        typeof options.intensity !== 'number' ||
        !Number.isFinite(options.intensity)
      ) {
        console.warn('[ExpoBlur] Ignoring non-finite intensity value');
      } else {
        this.validIntensity = Math.min(100, Math.max(0, options.intensity));
      }
    }

    if (options.tint !== undefined) {
      if (typeof options.tint === 'string' && options.tint.length > 0) {
        this.currentTint = options.tint;
      } else {
        this.currentTint = 'default';
      }
    }

    if (this.validIntensity <= 0) {
      this.blurRadius = 0;
      this.blurSaturation = 1;
      this.overlayColor = '#00000000';
      return;
    }

    const ratio: number = this.validIntensity / 100;
    const spec: TintEffectSpec = resolveTintEffect(this.currentTint, this.isDarkTheme());
    this.blurRadius = ratio * BASE_MAX_BLUR_RADIUS * spec.radiusScale;
    this.blurSaturation = 1 + 0.8 * ratio;
    this.overlayColor = formatOverlayColor(spec.rgbHex, ratio * spec.maxAlpha);
  }

  private createEffectOptions(radius: number, saturation: number, color: string): BackgroundEffectOptions {
    const effectOptions: BackgroundEffectOptions = {
      radius: radius,
      saturation: saturation,
      brightness: 1.0,
      color: color,
      adaptiveColor: AdaptiveColor.DEFAULT,
      policy: BlurStyleActivePolicy.ALWAYS_ACTIVE,
    };
    return effectOptions;
  }

  build() {
    Stack() {}
      .width('100%')
      .height('100%')
      .backgroundEffect(this.createEffectOptions(this.blurRadius, this.blurSaturation, this.overlayColor))
      .hitTestBehavior(HitTestMode.None)
  }
}
