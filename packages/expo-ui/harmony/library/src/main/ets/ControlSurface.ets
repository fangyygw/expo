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
  aboutToAppear(): void { this.update(); }
  @State private character: string = '';
  @State private items: SelectOption[] = [];
  private update(): void {
    this.options = JSON.parse(this.payload) as ControlOptions;
    if (this.options.kind === 'picker') {
      this.items = (this.options.choices ?? []).map((label: string): SelectOption => {
        const option: SelectOption = { value: label };
        return option;
      });
    }
    if (this.options.kind === 'icon') {
      this.character = '';
      const manager = resourceManager.getSystemResourceManager();
      const glyph = this.options.glyph ?? '';
      for (const name of [glyph, 'ohos_' + glyph]) {
        try {
          const code = manager.getSymbolByName(name);
          if (code > 0) {
            this.character = String.fromCodePoint(code);
            return;
          }
        } catch (error) {
          // Try the platform-prefixed spelling.
        }
      }
    }
  }
  private emit(type: string, value: Object): void {
    this.ctx.rnInstance.emitDeviceEvent('expo:view:' + this.viewId, new ControlEvent(type,value));
  }
  build() {
    Row({space: 8}) {
      if (this.options.kind === 'icon') {
        Text(this.character)
          .fontFamily('HM Symbol')
          .fontSize(String(this.options.iconSize ?? 24) + 'vp')
          .fontColor(this.options.tint ?? '#1d1d1f')
          .textAlign(TextAlign.Center)
          .width('100%').height('100%')
      } else if (this.options.kind === 'wheel' && this.options.choices?.length) {
        TextPicker({ range: this.options.choices, selected: Math.max(0, this.options.value) })
          .canLoop(false)
          .onChange((_text, index) => {
            if (typeof index === 'number') this.emit('onValueChange', index);
          })
          .layoutWeight(1)
          .height('100%')
      } else if (this.options.kind === 'picker') {
        Select(this.items)
          .selected(this.options.value)
          .value(this.options.label ?? '')
          .onSelect((index: number) => this.emit('onValueChange', index))
          .layoutWeight(1)
      } else if (this.options.kind === 'date') {
        DatePicker({
          start: new Date(this.options.min),
          end: new Date(this.options.max),
          selected: new Date(this.options.value)
        })
          .onDateChange((date: Date) => this.emit('onValueChange', date.getTime()))
          .width('100%').height('100%')
      } else if (this.options.kind === 'time') {
        TimePicker({ selected: new Date(this.options.value) })
          .useMilitaryTime(this.options.is24Hour ?? true)
          .onChange((time: TimePickerResult) => {
            const date = new Date(this.options.value);
            date.setHours(time.hour ?? date.getHours(), time.minute ?? date.getMinutes());
            this.emit('onValueChange', date.getTime());
          })
          .width('100%').height('100%')
      } else if (this.options.kind === 'button') {
        Button(this.options.label ?? '').onClick(() => this.emit('onPress',true)).layoutWeight(1)
      } else if (this.options.kind === 'slider') {
        Slider({value:this.options.value,min:this.options.min,max:this.options.max,step:this.options.step})
          .selectedColor(this.options.tint)
          .trackColor(this.options.trackTint)
          .blockColor(this.options.thumbTint)
          .onChange((value: number) => this.emit('onValueChange',value)).layoutWeight(1)
      } else {
        if (this.options.kind === 'switch') {
          Toggle({type:ToggleType.Switch,isOn:this.options.value === 1})
            .onChange((value: boolean) => this.emit('onValueChange',value))
        } else {
          Checkbox().select(this.options.value === 1)
            .onChange((value: boolean) => this.emit('onValueChange',value))
        }
        if (this.options.label) { Text(this.options.label).layoutWeight(1) }
      }
    }
    .enabled(!this.options.disabled)
    .width('100%')
    .height('100%')
  }
}
