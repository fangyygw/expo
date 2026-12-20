import { resourceManager } from '@kit.LocalizationKit';
import { RNComponentContext } from '@rnoh/react-native-openharmony';

class ControlOptions {
  public kind: string = '';
  public value: number = 0;
  public min: number = 0;
  public max: number = 1;
  public step?: number;
  public label?: string;
  public glyph?: string;
  public tint?: string;
  public iconSize?: number;
  public choices?: string[];
  public disabled?: boolean;
  public is24Hour?: boolean;
  public trackTint?: string;
  public thumbTint?: string;
}

class ControlEvent {
  public type: string;
  public data: Object;

  constructor(type: string, value: Object) {
    this.type = type;
    this.data = value;
  }
}

@Component
export struct ControlSurface {
  public ctx!: RNComponentContext;
  @Prop viewId: string = '';
  @Prop @Watch('update') payload: string = '{}';
  @State private options: ControlOptions = new ControlOptions();
  @State private character: string = '';
  @State private items: SelectOption[] = [];

  aboutToAppear(): void {
    this.update();
  }

  private safeIndex(length: number): number {
    if (length <= 0) {
      return 0;
    }
    const raw = this.options.value;
    if (typeof raw !== 'number' || !Number.isFinite(raw)) {
      return 0;
    }
    const index = Math.trunc(raw);
    if (index < 0) {
      return 0;
    }
    if (index >= length) {
      return length - 1;
    }
    return index;
  }

  private safeDate(timestamp: number | undefined, fallbackYear: number): Date {
    if (typeof timestamp === 'number' && Number.isFinite(timestamp)) {
      return new Date(timestamp);
    }
    return new Date(fallbackYear, 0, 1);
  }

  private safeSliderMin(): number {
    return typeof this.options.min === 'number' && Number.isFinite(this.options.min) ? this.options.min : 0;
  }

  private safeSliderMax(): number {
    const min = this.safeSliderMin();
    const rawMax = typeof this.options.max === 'number' && Number.isFinite(this.options.max) ? this.options.max : 1;
    return rawMax > min ? rawMax : min + 1;
  }

  private safeSliderValue(): number {
    const min = this.safeSliderMin();
    const max = this.safeSliderMax();
    const raw = typeof this.options.value === 'number' && Number.isFinite(this.options.value) ? this.options.value : min;
    return Math.max(min, Math.min(max, raw));
  }

  private update(): void {
    try {
      this.options = JSON.parse(this.payload) as ControlOptions;
    } catch (_error) {
      this.options = new ControlOptions();
    }
    if (this.options.kind === 'picker') {
      this.items = (this.options.choices ?? []).map((label: string): SelectOption => {
        const option: SelectOption = { value: label };
        return option;
      });
    }
    if (this.options.kind === 'icon') {
      this.character = '';
      const glyph = this.options.glyph ?? '';
      if (glyph.length === 0) {
        return;
      }
      try {
        const manager = resourceManager.getSystemResourceManager();
        for (const name of [glyph, 'ohos_' + glyph]) {
          try {
            const code = manager.getSymbolByName(name);
            if (code > 0) {
              this.character = String.fromCodePoint(code);
              return;
            }
          } catch (_error) {
            // Try the platform-prefixed spelling.
          }
        }
      } catch (_error) {
        // Ignore if system resource manager is unavailable.
      }
    }
  }

  private emit(type: string, value: Object): void {
    this.ctx.rnInstance.emitDeviceEvent('expo:view:' + this.viewId, new ControlEvent(type, value));
  }

  build() {
    Row({ space: 8 }) {
      if (this.options.kind === 'icon') {
        Text(this.character)
          .fontFamily('HM Symbol')
          .fontSize(String(this.options.iconSize ?? 24) + 'vp')
          .fontColor(this.options.tint ?? '#1d1d1f')
          .textAlign(TextAlign.Center)
          .width('100%')
          .height('100%')
      } else if (this.options.kind === 'wheel' && this.options.choices && this.options.choices.length > 0) {
        TextPicker({ range: this.options.choices, selected: this.safeIndex(this.options.choices.length) })
          .canLoop(false)
          .onChange((_text, index) => {
            if (typeof index === 'number') {
              this.emit('onValueChange', index);
            }
          })
          .layoutWeight(1)
          .height('100%')
      } else if (this.options.kind === 'picker') {
        Select(this.items)
          .selected(this.safeIndex(this.items.length))
          .value(this.options.label ?? '')
          .onSelect((index: number) => this.emit('onValueChange', index))
          .layoutWeight(1)
      } else if (this.options.kind === 'date') {
        DatePicker({
          start: this.safeDate(this.options.min, 1900),
          end: this.safeDate(this.options.max, 2100),
          selected: this.safeDate(this.options.value, 2026),
        })
          .onDateChange((date: Date) => this.emit('onValueChange', date.getTime()))
          .width('100%')
          .height('100%')
      } else if (this.options.kind === 'time') {
        TimePicker({ selected: this.safeDate(this.options.value, 2026) })
          .useMilitaryTime(this.options.is24Hour ?? true)
          .onChange((time: TimePickerResult) => {
            const date = this.safeDate(this.options.value, 2026);
            date.setHours(time.hour ?? date.getHours(), time.minute ?? date.getMinutes());
            this.emit('onValueChange', date.getTime());
          })
          .width('100%')
          .height('100%')
      } else if (this.options.kind === 'button') {
        Button(this.options.label ?? '')
          .onClick(() => this.emit('onPress', true))
          .layoutWeight(1)
      } else if (this.options.kind === 'slider') {
        Slider({
          value: this.safeSliderValue(),
          min: this.safeSliderMin(),
          max: this.safeSliderMax(),
          step: this.options.step,
        })
          .selectedColor(this.options.tint)
          .trackColor(this.options.trackTint)
          .blockColor(this.options.thumbTint)
          .onChange((value: number) => this.emit('onValueChange', value))
          .layoutWeight(1)
      } else {
        if (this.options.kind === 'switch') {
          Toggle({ type: ToggleType.Switch, isOn: this.options.value === 1 })
            .onChange((value: boolean) => this.emit('onValueChange', value))
        } else {
          Checkbox()
            .select(this.options.value === 1)
            .onChange((value: boolean) => this.emit('onValueChange', value))
        }
        if (this.options.label) {
          Text(this.options.label).layoutWeight(1)
        }
      }
    }
    .enabled(!this.options.disabled)
    .width('100%')
    .height('100%')
  }
}
