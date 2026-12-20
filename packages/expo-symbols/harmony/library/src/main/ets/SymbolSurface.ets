import { RNComponentContext } from '@rnoh/react-native-openharmony';
import { resourceManager } from '@kit.LocalizationKit';

const SYMBOL_NAME_PATTERN: RegExp = new RegExp('^[a-zA-Z0-9_]+$');
const SYMBOL_RESOURCE_TYPE: number = 40000;
const SYMBOL_WEIGHTS: string[] = [
  'ultraLight',
  'thin',
  'light',
  'regular',
  'medium',
  'semibold',
  'bold',
  'heavy',
  'black',
];

interface SymbolSettings {
  name?: string;
  size?: number;
  tintColor?: string;
  weight?: string;
  type?: string;
  colors?: string[];
}

function createSystemSymbolResource(name: string): Resource {
  const resource: Resource = $r('sys.symbol.' + name);
  resource.type = SYMBOL_RESOURCE_TYPE;
  return resource;
}

@Component
export struct SymbolSurface {
  public ctx!: RNComponentContext;
  @Prop viewId: string = '';
  @Prop @Watch('refresh') payload: string = '{}';
  @State private symbolResource: Resource | undefined = undefined;
  @State private glyphSize: number = 24;
  @State private thickness: number = 400;
  @State private strategy: SymbolRenderingStrategy = SymbolRenderingStrategy.SINGLE;
  @State private palette: ResourceColor[] = [];
  @State private hasCustomColors: boolean = false;

  aboutToAppear(): void {
    this.refresh();
  }

  private refresh(): void {
    let options: SymbolSettings = {};
    try {
      const parsed = JSON.parse(this.payload) as SymbolSettings;
      if (parsed !== null && parsed !== undefined) {
        options = parsed;
      }
    } catch (_error) {
      this.symbolResource = undefined;
      return;
    }

    const weightName = typeof options.weight === 'string' ? options.weight : 'regular';
    const weightIndex = SYMBOL_WEIGHTS.indexOf(weightName);
    this.thickness = weightIndex < 0 ? 400 : (weightIndex + 1) * 100;

    const rawSize = options.size;
    this.glyphSize = typeof rawSize === 'number' && Number.isFinite(rawSize) && rawSize >= 0 ? rawSize : 24;

    const typeName = typeof options.type === 'string' ? options.type : 'monochrome';
    const tint = typeof options.tintColor === 'string' && options.tintColor.length > 0 ? options.tintColor : '';

    const validColors: ResourceColor[] = [];
    if (Array.isArray(options.colors)) {
      for (let i = 0; i < options.colors.length && validColors.length < 3; i++) {
        const entry = options.colors[i];
        if (typeof entry === 'string' && entry.length > 0) {
          validColors.push(entry);
        }
      }
    }

    if (tint.length > 0) {
      this.strategy = typeName === 'hierarchical'
        ? SymbolRenderingStrategy.MULTIPLE_OPACITY
        : SymbolRenderingStrategy.SINGLE;
      this.palette = [tint];
      this.hasCustomColors = true;
    } else if (typeName === 'hierarchical') {
      this.strategy = SymbolRenderingStrategy.MULTIPLE_OPACITY;
      this.palette = [];
      this.hasCustomColors = false;
    } else if (typeName === 'palette') {
      if (validColors.length >= 2) {
        this.strategy = SymbolRenderingStrategy.MULTIPLE_COLOR;
        this.palette = validColors;
        this.hasCustomColors = true;
      } else {
        this.strategy = SymbolRenderingStrategy.SINGLE;
        this.palette = [];
        this.hasCustomColors = false;
      }
    } else if (typeName === 'multicolor') {
      this.strategy = SymbolRenderingStrategy.MULTIPLE_COLOR;
      this.palette = [];
      this.hasCustomColors = false;
    } else {
      this.strategy = SymbolRenderingStrategy.SINGLE;
      this.palette = [];
      this.hasCustomColors = false;
    }

    const name = typeof options.name === 'string' ? options.name : '';
    if (!SYMBOL_NAME_PATTERN.test(name)) {
      this.symbolResource = undefined;
      return;
    }
    try {
      const code = resourceManager.getSystemResourceManager().getSymbolByName(name);
      this.symbolResource = code > 0 ? createSystemSymbolResource(name) : undefined;
    } catch (_error) {
      this.symbolResource = undefined;
    }
  }

  build() {
    Stack({ alignContent: Alignment.Center }) {
      if (this.symbolResource !== undefined && this.glyphSize > 0) {
        if (this.hasCustomColors) {
          SymbolGlyph(this.symbolResource)
            .fontSize(String(this.glyphSize) + 'vp')
            .fontWeight(this.thickness)
            .renderingStrategy(this.strategy)
            .fontColor(this.palette)
        } else {
          SymbolGlyph(this.symbolResource)
            .fontSize(String(this.glyphSize) + 'vp')
            .fontWeight(this.thickness)
            .renderingStrategy(this.strategy)
        }
      }
    }
    .width('100%')
    .height('100%')
  }
}
