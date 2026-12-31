import {
  CapsuleSegmentButtonV2,
  SegmentButtonV2ItemOptions,
  SegmentButtonV2Items,
  TabSegmentButtonV2
} from '@kit.ArkUI';
import {
  ArkHostBridge,
  ArkModifierEntry,
  ArkNode,
  ArkSegmentOption,
  ArkSelectOptionItem,
  ArkSelectPayload,
  ArkSliderPayload,
  parseSliderChangeMode,
  safeColorMetrics
} from '../ArkTypes';
import { applyArkCommonModifiers, ArkNodeModifier, extractArkAnimation } from '../ArkModifiers';

class ArkCheckboxModifier implements AttributeModifier<CheckboxAttribute> {
  private readonly modifiers: ArkModifierEntry[];
  private readonly nodeId: string;
  private readonly emit: (nodeId: string, event: string, value: Object) => void;
  private readonly hasSelect: boolean;
  private readonly selectVal: boolean;
  private readonly isRtl: boolean;

  constructor(
    modifiers: ArkModifierEntry[],
    nodeId: string,
    emit: (nodeId: string, event: string, value: Object) => void,
    hasSelect: boolean,
    selectVal: boolean,
    isRtl: boolean = false
  ) {
    this.modifiers = modifiers;
    this.nodeId = nodeId;
    this.emit = emit;
    this.hasSelect = hasSelect;
    this.selectVal = selectVal;
    this.isRtl = isRtl;
  }

  public applyNormalAttribute(instance: CheckboxAttribute): void {
    if (this.hasSelect) {
      instance.select(this.selectVal);
    }
    applyArkCommonModifiers<CheckboxAttribute>(
      instance,
      this.modifiers,
      this.nodeId,
      this.emit,
      false,
      true,
      this.isRtl
    );
  }
}

@ComponentV2
export struct ArkSegmentButtonView {
  @Param segmentType: string = 'tab';
  @Param optionsJson: string = '[]';
  @Param selectedIndex: number = 0;
  @Param tintColor: string = '';
  @Param bgColor: string = '';
  @Param fontColor: string = '';
  @Param selectedFontColor: string = '';
  @Param selectedBgColor: string = '';
  @Param isDark: boolean = false;
  @Param isRtl: boolean = false;
  @Param disabled: boolean = false;
  @Event onSelect: (index: number) => void = (_index: number): void => {};
  private lastEmittedIndex: number = -1;

  @Computed
  private get parsedOptions(): ArkSegmentOption[] {
    try {
      const raw = JSON.parse(this.optionsJson) as ArkSegmentOption[];
      if (Array.isArray(raw)) {
        return raw;
      }
    } catch (_error) {
      // Fall through to empty list.
    }
    return [];
  }

  @Computed
  private get items(): SegmentButtonV2Items {
    const parsed = this.parsedOptions;
    const opts: SegmentButtonV2ItemOptions[] = [];
    for (let i = 0; i < parsed.length; i++) {
      const entry = parsed[i];
      const item: SegmentButtonV2ItemOptions = {
        text: entry.text,
        enabled: !this.disabled && entry.enabled !== false
      };
      opts.push(item);
    }
    return new SegmentButtonV2Items(opts);
  }

  private emitSelection(index: number): void {
    if (this.disabled || index < 0) {
      return;
    }
    if (index === this.selectedIndex && index === this.lastEmittedIndex) {
      return;
    }
    this.lastEmittedIndex = index;
    this.onSelect(index);
  }

  build() {
    if (this.parsedOptions.length < 2 || this.parsedOptions.length > 5) {
      Row({ space: 4 }) {
        ForEach(this.parsedOptions, (entry: ArkSegmentOption, idx: number) => {
          Button(entry.text, { type: ButtonType.Normal, stateEffect: true })
            .layoutWeight(1)
            .height(34)
            .borderRadius(this.segmentType === 'capsule' ? 17 : 8)
            .fontSize(13)
            .fontColor(
              idx === this.selectedIndex
                ? (this.selectedFontColor.length > 0
                  ? this.selectedFontColor
                  : (this.segmentType === 'capsule' || this.tintColor.length > 0
                    ? '#ffffff'
                    : (this.isDark ? '#ffffff' : '#111827')))
                : (this.fontColor.length > 0
                  ? this.fontColor
                  : (this.isDark ? '#f3f4f6' : '#1f2937'))
            )
            .backgroundColor(
              idx === this.selectedIndex
                ? (this.selectedBgColor.length > 0
                  ? this.selectedBgColor
                  : (this.tintColor.length > 0
                    ? this.tintColor
                    : (this.segmentType === 'capsule'
                      ? '#0a59f7'
                      : (this.isDark ? '#48484a' : '#ffffff'))))
                : Color.Transparent
            )
            .enabled(!this.disabled && entry.enabled !== false)
            .onClick(() => {
              this.emitSelection(idx);
            })
        }, (entry: ArkSegmentOption, idx: number) => String(idx) + ':' + entry.text)
      }
      .width('100%')
      .padding(3)
      .borderRadius(this.segmentType === 'capsule' ? 20 : 10)
      .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
      .backgroundColor(
        this.bgColor.length > 0 ? this.bgColor : (this.isDark ? '#2c2c2e' : '#e5e7eb')
      )
    } else if (this.segmentType === 'capsule') {
      CapsuleSegmentButtonV2({
        items: this.items,
        selectedIndex: this.selectedIndex >= 0 ? this.selectedIndex : undefined,
        $selectedIndex: (index: number) => {
          this.emitSelection(index);
        },
        buttonBackgroundBlurStyle: BlurStyle.NONE,
        buttonBackgroundColor: safeColorMetrics(
          this.bgColor.length > 0 ? this.bgColor : (this.isDark ? '#ff2c2c2e' : '#ffe5e7eb'),
          '#ffe5e7eb'
        ),
        itemFontColor: safeColorMetrics(
          this.fontColor.length > 0 ? this.fontColor : (this.isDark ? '#fff3f4f6' : '#ff1f2937'),
          '#ff1f2937'
        ),
        itemSelectedFontColor: safeColorMetrics(
          this.selectedFontColor.length > 0 ? this.selectedFontColor : '#ffffffff',
          '#ffffffff'
        ),
        itemSelectedBackgroundColor: safeColorMetrics(
          this.selectedBgColor.length > 0
            ? this.selectedBgColor
            : (this.tintColor.length > 0 ? this.tintColor : '#ff0a59f7'),
          '#ff0a59f7'
        ),
        onItemClicked: (index: number) => {
          this.emitSelection(index);
        }
      })
    } else {
      TabSegmentButtonV2({
        items: this.items,
        selectedIndex: this.selectedIndex >= 0 ? this.selectedIndex : undefined,
        $selectedIndex: (index: number) => {
          this.emitSelection(index);
        },
        buttonBackgroundBlurStyle: BlurStyle.NONE,
        buttonBackgroundColor: safeColorMetrics(
          this.bgColor.length > 0 ? this.bgColor : (this.isDark ? '#ff2c2c2e' : '#ffe5e7eb'),
          '#ffe5e7eb'
        ),
        itemFontColor: safeColorMetrics(
          this.fontColor.length > 0 ? this.fontColor : (this.isDark ? '#fff3f4f6' : '#ff1f2937'),
          '#ff1f2937'
        ),
        itemSelectedFontColor: safeColorMetrics(
          this.selectedFontColor.length > 0
            ? this.selectedFontColor
            : (this.tintColor.length > 0
              ? '#ffffffff'
              : (this.isDark ? '#ffffffff' : '#ff111827')),
          '#ff111827'
        ),
        itemSelectedBackgroundColor: safeColorMetrics(
          this.selectedBgColor.length > 0
            ? this.selectedBgColor
            : (this.tintColor.length > 0
              ? this.tintColor
              : (this.isDark ? '#ff48484a' : '#ffffffff')),
          '#ffffffff'
        ),
        onItemClicked: (index: number) => {
          this.emitSelection(index);
        }
      })
    }
  }
}

function resolveSliderStyle(style?: string): SliderStyle {
  if (style === 'inSet') return SliderStyle.InSet;
  if (style === 'none') return SliderStyle.NONE;
  return SliderStyle.OutSet;
}

function buildSelectOptions(items?: ArkSelectOptionItem[]): SelectOption[] {
  const result: SelectOption[] = [];
  if (!items) {
    return result;
  }
  for (let i = 0; i < items.length; i++) {
    const entry = items[i];
    const opt: SelectOption = { value: entry.value };
    if (entry.icon !== undefined && entry.icon.length > 0) {
      opt.icon = entry.icon;
    }
    result.push(opt);
  }
  return result;
}

function buildCheckboxMark(node: ArkNode): MarkStyle | undefined {
  if (
    node.props.markColor === undefined &&
    node.props.markSize === undefined &&
    node.props.markStrokeWidth === undefined
  ) {
    return undefined;
  }
  const style: MarkStyle = {};
  if (node.props.markColor !== undefined) style.strokeColor = node.props.markColor;
  if (node.props.markSize !== undefined) style.size = node.props.markSize;
  if (node.props.markStrokeWidth !== undefined) style.strokeWidth = node.props.markStrokeWidth;
  return style;
}

@Component
export struct ArkToggleLeafNode {
  @Prop node: ArkNode;
  @Prop isRtl: boolean = false;
  public host!: ArkHostBridge;
  @State private resyncTick: number = 0;
  private resyncTimer: number = -1;

  aboutToDisappear(): void {
    if (this.resyncTimer !== -1) {
      clearTimeout(this.resyncTimer);
      this.resyncTimer = -1;
    }
  }

  build() {
    Row() {
      ForEach([this.resyncTick], (_tick: number) => {
        Toggle({
          type: this.node.props.toggleType === 'checkbox' ? ToggleType.Checkbox : ToggleType.Switch,
          isOn: this.node.props.isOn === true
        })
          .selectedColor(
            this.node.props.selectedColor !== undefined ? this.node.props.selectedColor : undefined
          )
          .switchPointColor(
            this.node.props.switchPointColor !== undefined
              ? this.node.props.switchPointColor
              : undefined
          )
          .onChange((isOn: boolean) => {
            const propOn = this.node.props.isOn === true;
            if (this.node.props.hasOnChange === true && isOn !== propOn) {
              this.host.emit(this.node.id, 'onChange', isOn);
              if (this.resyncTimer !== -1) {
                clearTimeout(this.resyncTimer);
              }
              this.resyncTimer = setTimeout(() => {
                this.resyncTimer = -1;
                const latest = this.host.getNode(this.node.id);
                if (latest !== undefined && (latest.props.isOn === true) !== isOn) {
                  this.resyncTick += 1;
                }
              }, 80);
            }
          })
          .attributeModifier(
            new ArkNodeModifier<ToggleAttribute>(
              this.node.modifiers,
              this.node.id,
              this.host.emit,
              false,
              true,
              this.isRtl
            )
          )
          .animation(extractArkAnimation(this.node.modifiers))
      }, (tick: number) => String(tick))
    }
    .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
  }
}

@Component
export struct ArkCheckboxNode {
  @Prop node: ArkNode;
  @Prop isRtl: boolean = false;
  public host!: ArkHostBridge;

  build() {
    Checkbox({
      name: this.node.props.name !== undefined ? this.node.props.name : '',
      group: this.node.props.group !== undefined ? this.node.props.group : ''
    })
      .selectedColor(
        this.node.props.selectedColor !== undefined ? this.node.props.selectedColor : undefined
      )
      .unselectedColor(
        this.node.props.unselectedColor !== undefined ? this.node.props.unselectedColor : undefined
      )
      .shape(
        this.node.props.shape === 'roundedSquare'
          ? CheckBoxShape.ROUNDED_SQUARE
          : CheckBoxShape.CIRCLE
      )
      .mark(buildCheckboxMark(this.node))
      .onChange((value: boolean) => {
        if (this.node.props.hasOnChange === true) {
          if (this.node.props.select === undefined || value !== this.node.props.select) {
            this.host.emit(this.node.id, 'onChange', value);
          }
        }
      })
      .attributeModifier(
        new ArkCheckboxModifier(
          this.node.modifiers,
          this.node.id,
          this.host.emit,
          this.node.props.select !== undefined,
          this.node.props.select === true,
          this.isRtl
        )
      )
      .animation(extractArkAnimation(this.node.modifiers))
  }
}

@Component
export struct ArkSliderNode {
  @Prop node: ArkNode;
  @Prop isRtl: boolean = false;
  public host!: ArkHostBridge;

  build() {
    Slider({
      value: this.node.props.value !== undefined ? this.node.props.value : 0,
      min: this.node.props.min !== undefined ? this.node.props.min : 0,
      max: this.node.props.max !== undefined ? this.node.props.max : 100,
      step: this.node.props.step !== undefined && this.node.props.step > 0 ? this.node.props.step : 1,
      style: resolveSliderStyle(this.node.props.sliderStyle),
      direction: this.node.props.direction === 'vertical' ? Axis.Vertical : Axis.Horizontal,
      reverse: this.node.props.reverse === true
    })
      .showSteps(this.node.props.showSteps === true)
      .showTips(this.node.props.showTips === true)
      .blockColor(this.node.props.blockColor !== undefined ? this.node.props.blockColor : undefined)
      .trackColor(this.node.props.trackColor !== undefined ? this.node.props.trackColor : undefined)
      .selectedColor(
        this.node.props.selectedColor !== undefined ? this.node.props.selectedColor : undefined
      )
      .trackThickness(
        this.node.props.trackThickness !== undefined ? this.node.props.trackThickness : undefined
      )
      .onChange((value: number, mode: SliderChangeMode) => {
        if (this.node.props.hasOnChange === true) {
          this.host.emit(
            this.node.id,
            'onChange',
            new ArkSliderPayload(value, parseSliderChangeMode(mode))
          );
        }
      })
      .attributeModifier(
        new ArkNodeModifier<SliderAttribute>(
          this.node.modifiers,
          this.node.id,
          this.host.emit,
          false,
          true,
          this.isRtl
        )
      )
      .animation(extractArkAnimation(this.node.modifiers))
  }
}

@Component
export struct ArkSegmentButtonNode {
  @Prop node: ArkNode;
  @Prop isDark: boolean = false;
  @Prop isRtl: boolean = false;
  public host!: ArkHostBridge;

  build() {
    Stack() {
      ArkSegmentButtonView({
        segmentType: this.node.props.segmentType !== undefined ? this.node.props.segmentType : 'tab',
        optionsJson: JSON.stringify(
          this.node.props.segmentOptions !== undefined ? this.node.props.segmentOptions : []
        ),
        selectedIndex:
          this.node.props.selectedIndex !== undefined ? this.node.props.selectedIndex : 0,
        tintColor: this.node.props.tintColor !== undefined ? this.node.props.tintColor : '',
        bgColor:
          this.node.props.backgroundColor !== undefined ? this.node.props.backgroundColor : '',
        fontColor: this.node.props.fontColor !== undefined ? this.node.props.fontColor : '',
        selectedFontColor:
          this.node.props.selectedFontColor !== undefined ? this.node.props.selectedFontColor : '',
        selectedBgColor:
          this.node.props.selectedBackgroundColor !== undefined
            ? this.node.props.selectedBackgroundColor
            : '',
        isDark: this.isDark,
        isRtl: this.isRtl,
        disabled: this.node.props.disabled === true,
        onSelect: (index: number) => {
          if (this.node.props.hasOnChange === true) {
            this.host.emit(this.node.id, 'onChange', index);
          }
        }
      })
    }
    .opacity(this.node.props.disabled === true ? 0.45 : 1)
    .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
    .attributeModifier(
      new ArkNodeModifier<StackAttribute>(
        this.node.modifiers,
        this.node.id,
        this.host.emit,
        false,
        true,
        this.isRtl
      )
    )
    .animation(extractArkAnimation(this.node.modifiers))
  }
}

@Component
export struct ArkSelectNode {
  @Prop node: ArkNode;
  @Prop isDark: boolean = false;
  @Prop isRtl: boolean = false;
  public host!: ArkHostBridge;

  build() {
    Select(buildSelectOptions(this.node.props.selectOptions))
      .selected(this.node.props.selectedIndex !== undefined ? this.node.props.selectedIndex : 0)
      .value(this.node.props.selectValue !== undefined ? this.node.props.selectValue : '')
      .fontColor(
        this.node.props.fontColor !== undefined
          ? this.node.props.fontColor
          : (this.isDark ? '#f5f5f7' : '#182431')
      )
      .selectedOptionBgColor(
        this.node.props.selectedOptionBgColor !== undefined
          ? this.node.props.selectedOptionBgColor
          : undefined
      )
      .selectedOptionFontColor(
        this.node.props.selectedOptionFontColor !== undefined
          ? this.node.props.selectedOptionFontColor
          : undefined
      )
      .optionBgColor(
        this.node.props.optionBgColor !== undefined ? this.node.props.optionBgColor : undefined
      )
      .optionFontColor(
        this.node.props.optionFontColor !== undefined ? this.node.props.optionFontColor : undefined
      )
      .space(this.node.props.space !== undefined ? this.node.props.space : 8)
      .arrowPosition(
        this.node.props.arrowPosition === 'start' ? ArrowPosition.START : ArrowPosition.END
      )
      .onSelect((index: number, value: string) => {
        if (this.node.props.hasOnSelect === true) {
          this.host.emit(this.node.id, 'onSelect', new ArkSelectPayload(index, value));
        }
      })
      .attributeModifier(
        new ArkNodeModifier<SelectAttribute>(
          this.node.modifiers,
          this.node.id,
          this.host.emit,
          false,
          true,
          this.isRtl
        )
      )
      .animation(extractArkAnimation(this.node.modifiers))
  }
}
