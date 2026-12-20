import { RNComponentContext } from '@rnoh/react-native-openharmony';

interface BlurPropsPayload {
  intensity?: number | null;
  tint?: string | null;
  blurMethod?: string | null;
  blurReductionFactor?: number | null;
  blurTargetId?: number | null;
}

interface ResolvedTintStyle {
  style: BlurStyle;
  colorMode: ThemeColorMode;
}

function resolveTintStyle(tint: string): ResolvedTintStyle {
  switch (tint) {
    case 'extraLight':
      return { style: BlurStyle.COMPONENT_ULTRA_THIN, colorMode: ThemeColorMode.LIGHT };
    case 'systemUltraThinMaterial':
      return { style: BlurStyle.COMPONENT_ULTRA_THIN, colorMode: ThemeColorMode.SYSTEM };
    case 'systemUltraThinMaterialLight':
      return { style: BlurStyle.COMPONENT_ULTRA_THIN, colorMode: ThemeColorMode.LIGHT };
    case 'systemUltraThinMaterialDark':
      return { style: BlurStyle.COMPONENT_ULTRA_THIN, colorMode: ThemeColorMode.DARK };

    case 'light':
      return { style: BlurStyle.COMPONENT_THIN, colorMode: ThemeColorMode.LIGHT };
    case 'systemThinMaterial':
      return { style: BlurStyle.COMPONENT_THIN, colorMode: ThemeColorMode.SYSTEM };
    case 'systemThinMaterialLight':
      return { style: BlurStyle.COMPONENT_THIN, colorMode: ThemeColorMode.LIGHT };
    case 'systemThinMaterialDark':
      return { style: BlurStyle.COMPONENT_THIN, colorMode: ThemeColorMode.DARK };

    case 'default':
    case 'regular':
    case 'systemMaterial':
      return { style: BlurStyle.COMPONENT_REGULAR, colorMode: ThemeColorMode.SYSTEM };
    case 'systemMaterialLight':
      return { style: BlurStyle.COMPONENT_REGULAR, colorMode: ThemeColorMode.LIGHT };
    case 'dark':
    case 'systemMaterialDark':
      return { style: BlurStyle.COMPONENT_REGULAR, colorMode: ThemeColorMode.DARK };

    case 'systemThickMaterial':
      return { style: BlurStyle.COMPONENT_THICK, colorMode: ThemeColorMode.SYSTEM };
    case 'systemThickMaterialLight':
      return { style: BlurStyle.COMPONENT_THICK, colorMode: ThemeColorMode.LIGHT };
    case 'systemThickMaterialDark':
      return { style: BlurStyle.COMPONENT_THICK, colorMode: ThemeColorMode.DARK };

    case 'prominent':
    case 'systemChromeMaterial':
      return { style: BlurStyle.COMPONENT_ULTRA_THICK, colorMode: ThemeColorMode.SYSTEM };
    case 'systemChromeMaterialLight':
      return { style: BlurStyle.COMPONENT_ULTRA_THICK, colorMode: ThemeColorMode.LIGHT };
    case 'systemChromeMaterialDark':
      return { style: BlurStyle.COMPONENT_ULTRA_THICK, colorMode: ThemeColorMode.DARK };

    default:
      return { style: BlurStyle.COMPONENT_REGULAR, colorMode: ThemeColorMode.SYSTEM };
  }
}

@Component
export struct BlurSurface {
  public ctx!: RNComponentContext;
  @Prop viewId: string = '';
  @Prop @Watch('update') payload: string = '{}';
  @State private blurStyle: BlurStyle = BlurStyle.COMPONENT_REGULAR;
  @State private colorMode: ThemeColorMode = ThemeColorMode.SYSTEM;
  @State private blurScale: number = 0.5;
  private validIntensity: number = 50;
  private currentTint: string = 'default';

  aboutToAppear(): void {
    this.update();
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

    const resolved: ResolvedTintStyle = resolveTintStyle(this.currentTint);
    this.colorMode = resolved.colorMode;
    if (this.validIntensity <= 0) {
      this.blurStyle = BlurStyle.NONE;
      this.blurScale = 0;
    } else {
      this.blurStyle = resolved.style;
      this.blurScale = this.validIntensity / 100;
    }
  }

  private createBlurOptions(colorMode: ThemeColorMode, scale: number): BackgroundBlurStyleOptions {
    const blurOptions: BackgroundBlurStyleOptions = {
      colorMode: colorMode,
      adaptiveColor: AdaptiveColor.DEFAULT,
      scale: scale,
      policy: BlurStyleActivePolicy.ALWAYS_ACTIVE,
    };
    return blurOptions;
  }

  build() {
    Stack() {}
      .width('100%')
      .height('100%')
      .backgroundBlurStyle(this.blurStyle, this.createBlurOptions(this.colorMode, this.blurScale))
      .hitTestBehavior(HitTestMode.None)
  }
}
