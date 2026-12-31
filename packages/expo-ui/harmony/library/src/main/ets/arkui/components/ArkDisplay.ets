import { resourceManager } from '@kit.LocalizationKit';
import {
  ArkHostBridge,
  ArkImageCompletePayload,
  ArkNode,
  parseCopyOption,
  parseDecorationType,
  parseFontWeight,
  parseImageFit,
  parseImageInterpolation,
  parseTextAlign,
  parseTextCase,
  parseTextOverflow
} from '../ArkTypes';
import { ArkNodeModifier, extractArkAnimation } from '../ArkModifiers';

const SYMBOL_NAME_PATTERN: RegExp = new RegExp('^[a-zA-Z0-9_]+$');
const SYMBOL_RESOURCE_TYPE: number = 40000;

export function resolveSymbolResource(rawName: string): Resource | undefined {
  if (!SYMBOL_NAME_PATTERN.test(rawName)) {
    return undefined;
  }
  try {
    const manager = resourceManager.getSystemResourceManager();
    const candidates: string[] = [rawName, 'ohos_' + rawName];
    for (let i = 0; i < candidates.length; i++) {
      const candidate = candidates[i];
      try {
        const code = manager.getSymbolByName(candidate);
        if (code > 0) {
          const res: Resource = $r('sys.symbol.' + candidate);
          res.type = SYMBOL_RESOURCE_TYPE;
          return res;
        }
      } catch (_error) {
        // Try next candidate spelling.
      }
    }
  } catch (_error) {
    // Ignore if system resource manager is unavailable.
  }
  return undefined;
}

function resolveSymbolRendering(value?: string): SymbolRenderingStrategy {
  if (value === 'multipleColor') return SymbolRenderingStrategy.MULTIPLE_COLOR;
  if (value === 'multipleOpacity') return SymbolRenderingStrategy.MULTIPLE_OPACITY;
  return SymbolRenderingStrategy.SINGLE;
}

function resolveSymbolEffect(value?: string): SymbolEffectStrategy {
  if (value === 'scale') return SymbolEffectStrategy.SCALE;
  if (value === 'hierarchical') return SymbolEffectStrategy.HIERARCHICAL;
  return SymbolEffectStrategy.NONE;
}

function resolveLineCap(value?: string): LineCapStyle {
  if (value === 'round') return LineCapStyle.Round;
  if (value === 'square') return LineCapStyle.Square;
  return LineCapStyle.Butt;
}

@Component
export struct ArkTextNode {
  @Prop node: ArkNode;
  @Prop isDark: boolean = false;
  @Prop isRtl: boolean = false;
  public host!: ArkHostBridge;

  build() {
    Text(this.node.props.text !== undefined ? this.node.props.text : '')
      .fontSize(this.node.props.fontSize !== undefined ? this.node.props.fontSize : 15)
      .fontColor(
        this.node.props.fontColor !== undefined
          ? this.node.props.fontColor
          : (this.isDark ? '#f5f5f7' : '#182431')
      )
      .fontWeight(parseFontWeight(this.node.props.fontWeight, this.node.props.fontWeightNum))
      .fontStyle(this.node.props.fontStyle === 'italic' ? FontStyle.Italic : FontStyle.Normal)
      .fontFamily(this.node.props.fontFamily !== undefined ? this.node.props.fontFamily : undefined)
      .textAlign(parseTextAlign(this.node.props.textAlign))
      .maxLines(this.node.props.maxLines !== undefined ? this.node.props.maxLines : undefined)
      .textOverflow({ overflow: parseTextOverflow(this.node.props.textOverflow) })
      .lineHeight(this.node.props.lineHeight !== undefined ? this.node.props.lineHeight : undefined)
      .letterSpacing(
        this.node.props.letterSpacing !== undefined ? this.node.props.letterSpacing : undefined
      )
      .decoration({
        type: parseDecorationType(this.node.props.decorationType),
        color:
          this.node.props.decorationColor !== undefined
            ? this.node.props.decorationColor
            : (this.node.props.fontColor !== undefined
              ? this.node.props.fontColor
              : (this.isDark ? '#f5f5f7' : '#182431'))
      })
      .textCase(parseTextCase(this.node.props.textCase))
      .copyOption(parseCopyOption(this.node.props.copyOption))
      .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
      .attributeModifier(
        new ArkNodeModifier<TextAttribute>(
          this.node.modifiers,
          this.node.id,
          this.host.emit,
          true,
          true,
          this.isRtl
        )
      )
      .animation(extractArkAnimation(this.node.modifiers))
  }
}

@Component
export struct ArkSymbolGlyphNode {
  @Prop node: ArkNode;
  @Prop isDark: boolean = false;
  @Prop isRtl: boolean = false;
  public host!: ArkHostBridge;

  build() {
    SymbolGlyph(
      resolveSymbolResource(this.node.props.name !== undefined ? this.node.props.name : 'star_fill')
    )
      .fontSize(this.node.props.fontSize !== undefined ? this.node.props.fontSize : 24)
      .fontWeight(parseFontWeight(this.node.props.fontWeight, this.node.props.fontWeightNum))
      .renderingStrategy(resolveSymbolRendering(this.node.props.renderingStrategy))
      .effectStrategy(resolveSymbolEffect(this.node.props.effectStrategy))
      .fontColor(
        this.node.props.fontColors !== undefined && this.node.props.fontColors.length > 0
          ? this.node.props.fontColors
          : (this.node.props.fontColor !== undefined
            ? [this.node.props.fontColor]
            : [this.isDark ? '#f5f5f7' : '#182431'])
      )
      .accessibilityText(
        this.node.props.accessibilityText !== undefined && this.node.props.accessibilityText.length > 0
          ? this.node.props.accessibilityText
          : undefined
      )
      .attributeModifier(
        new ArkNodeModifier<SymbolGlyphAttribute>(
          this.node.modifiers,
          this.node.id,
          this.host.emit,
          true,
          true,
          this.isRtl
        )
      )
      .animation(extractArkAnimation(this.node.modifiers))
  }
}

@Component
export struct ArkImageNode {
  @Prop node: ArkNode;
  @Prop isRtl: boolean = false;
  public host!: ArkHostBridge;

  build() {
    Image(this.node.props.source !== undefined ? this.node.props.source : '')
      .objectFit(parseImageFit(this.node.props.objectFit))
      .interpolation(parseImageInterpolation(this.node.props.interpolation))
      .renderMode(
        this.node.props.renderMode === 'template'
          ? ImageRenderMode.Template
          : ImageRenderMode.Original
      )
      .fillColor(this.node.props.fillColor !== undefined ? this.node.props.fillColor : undefined)
      .alt(this.node.props.alt !== undefined ? this.node.props.alt : undefined)
      .autoResize(this.node.props.autoResize !== undefined ? this.node.props.autoResize : true)
      .draggable(this.node.props.draggable === true)
      .onComplete((event) => {
        if (this.node.props.hasOnComplete === true && event !== undefined) {
          this.host.emit(
            this.node.id,
            'onComplete',
            new ArkImageCompletePayload(event.width, event.height, event.loadingStatus)
          );
        }
      })
      .onError((error: ImageError) => {
        if (this.node.props.hasOnError === true) {
          this.host.emit(
            this.node.id,
            'onError',
            error.message !== undefined ? error.message : 'Image load error'
          );
        }
      })
      .accessibilityText(
        this.node.props.accessibilityText !== undefined && this.node.props.accessibilityText.length > 0
          ? this.node.props.accessibilityText
          : undefined
      )
      .attributeModifier(
        new ArkNodeModifier<ImageAttribute>(
          this.node.modifiers,
          this.node.id,
          this.host.emit,
          true,
          true,
          this.isRtl
        )
      )
      .animation(extractArkAnimation(this.node.modifiers))
  }
}

@Component
export struct ArkDividerNode {
  @Prop node: ArkNode;
  @Prop isDark: boolean = false;
  @Prop isRtl: boolean = false;
  public host!: ArkHostBridge;

  build() {
    Divider()
      .vertical(this.node.props.vertical === true)
      .strokeWidth(this.node.props.strokeWidth !== undefined ? this.node.props.strokeWidth : 1)
      .color(
        this.node.props.color !== undefined
          ? this.node.props.color
          : (this.isDark ? '#3a3a3c' : '#e5e7eb')
      )
      .lineCap(resolveLineCap(this.node.props.lineCap))
      .attributeModifier(
        new ArkNodeModifier<DividerAttribute>(
          this.node.modifiers,
          this.node.id,
          this.host.emit,
          true,
          true,
          this.isRtl
        )
      )
      .animation(extractArkAnimation(this.node.modifiers))
  }
}
