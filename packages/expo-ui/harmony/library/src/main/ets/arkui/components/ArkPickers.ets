import {
  ArkHostBridge,
  ArkNode,
  ArkTextPickerPayload,
  ArkTimePayload
} from '../ArkTypes';
import { ArkNodeModifier, extractArkAnimation } from '../ArkModifiers';

function safeDate(ts?: number, fallbackYear?: number): Date {
  if (ts !== undefined && Number.isFinite(ts)) {
    return new Date(ts);
  }
  if (fallbackYear !== undefined) {
    return new Date(fallbackYear, 0, 1);
  }
  return new Date();
}

function resolveCalendarAlign(value?: string): CalendarAlign {
  if (value === 'start') return CalendarAlign.START;
  if (value === 'center') return CalendarAlign.CENTER;
  return CalendarAlign.END;
}

function buildZeroIndices(count: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    out.push(0);
  }
  return out;
}

function sameNumberArray(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

@Component
export struct ArkTextPickerNode {
  @Prop @Watch('syncSelected') node: ArkNode;
  @Prop isRtl: boolean = false;
  public host!: ArkHostBridge;
  @State private localSingle: number = 0;
  @State private localMulti: number[] = [];

  aboutToAppear(): void {
    this.syncSelected();
  }

  private syncSelected(): void {
    if (this.node.props.selectedIndex !== undefined) {
      this.localSingle = this.node.props.selectedIndex;
    }
    if (this.node.props.selectedIndices !== undefined) {
      this.localMulti = this.node.props.selectedIndices;
    } else if (
      this.node.props.pickerMultiRange !== undefined &&
      this.localMulti.length !== this.node.props.pickerMultiRange.length
    ) {
      this.localMulti = buildZeroIndices(this.node.props.pickerMultiRange.length);
    }
  }

  private resolveMultiSelected(): number[] {
    const cols =
      this.node.props.pickerMultiRange !== undefined ? this.node.props.pickerMultiRange.length : 0;
    if (this.node.props.selectedIndices !== undefined) {
      return this.node.props.selectedIndices;
    }
    if (this.localMulti.length === cols) {
      return this.localMulti;
    }
    return buildZeroIndices(cols);
  }

  build() {
    if (
      this.node.props.pickerMultiRange !== undefined &&
      this.node.props.pickerMultiRange.length > 0
    ) {
      Column() {
        ForEach(['multi:' + String(this.node.props.pickerMultiRange.length)], (_k: string) => {
          TextPicker({
            range: this.node.props.pickerMultiRange!,
            selected: this.resolveMultiSelected()
          })
            .selectedIndex(this.resolveMultiSelected())
            .canLoop(this.node.props.canLoop !== false)
            .defaultPickerItemHeight(
              this.node.props.defaultPickerItemHeight !== undefined
                ? this.node.props.defaultPickerItemHeight
                : 40
            )
            .onChange((value: string | string[], index: number | number[]) => {
              if (Array.isArray(index)) {
                const idxArr = index as number[];
                if (
                  this.node.props.selectedIndices !== undefined &&
                  sameNumberArray(idxArr, this.node.props.selectedIndices)
                ) {
                  return;
                }
                this.localMulti = idxArr;
              }
              if (this.node.props.hasOnChange === true) {
                this.host.emit(this.node.id, 'onChange', new ArkTextPickerPayload(value, index));
              }
            })
            .attributeModifier(
              new ArkNodeModifier<TextPickerAttribute>(
                this.node.modifiers,
                this.node.id,
                this.host.emit,
                false,
                true,
                this.isRtl
              )
            )
            .animation(extractArkAnimation(this.node.modifiers))
        }, (k: string) => k)
      }
    } else if (this.node.props.pickerRange !== undefined && this.node.props.pickerRange.length > 0) {
      TextPicker({
        range: this.node.props.pickerRange,
        selected:
          this.node.props.selectedIndex !== undefined
            ? this.node.props.selectedIndex
            : this.localSingle
      })
        .selectedIndex(
          this.node.props.selectedIndex !== undefined
            ? this.node.props.selectedIndex
            : this.localSingle
        )
        .canLoop(this.node.props.canLoop !== false)
        .defaultPickerItemHeight(
          this.node.props.defaultPickerItemHeight !== undefined
            ? this.node.props.defaultPickerItemHeight
            : 40
        )
        .onChange((value: string | string[], index: number | number[]) => {
          if (typeof index === 'number') {
            if (this.node.props.selectedIndex !== undefined && index === this.node.props.selectedIndex) {
              return;
            }
            this.localSingle = index;
          }
          if (this.node.props.hasOnChange === true) {
            this.host.emit(this.node.id, 'onChange', new ArkTextPickerPayload(value, index));
          }
        })
        .attributeModifier(
          new ArkNodeModifier<TextPickerAttribute>(
            this.node.modifiers,
            this.node.id,
            this.host.emit,
            false,
            true,
            this.isRtl
          )
        )
        .animation(extractArkAnimation(this.node.modifiers))
    } else {
      Stack().width(0).height(0)
    }
  }
}

@Component
export struct ArkDatePickerNode {
  @Prop @Watch('syncDate') node: ArkNode;
  @Prop isRtl: boolean = false;
  public host!: ArkHostBridge;
  @State private localTs: number = Date.now();

  aboutToAppear(): void {
    if (this.node.props.selectedTimestamp !== undefined) {
      this.localTs = this.node.props.selectedTimestamp;
    }
  }

  private syncDate(): void {
    if (this.node.props.selectedTimestamp !== undefined) {
      this.localTs = this.node.props.selectedTimestamp;
    }
  }

  build() {
    DatePicker({
      start: safeDate(this.node.props.startTimestamp, 1970),
      end: safeDate(this.node.props.endTimestamp, 2100),
      selected: safeDate(
        this.node.props.selectedTimestamp !== undefined
          ? this.node.props.selectedTimestamp
          : this.localTs
      )
    })
      .lunar(this.node.props.lunar === true)
      .onDateChange((value: Date) => {
        const ts = value.getTime();
        if (this.node.props.selectedTimestamp === undefined) {
          this.localTs = ts;
        }
        if (this.node.props.hasOnChange === true) {
          this.host.emit(this.node.id, 'onChange', ts);
        }
      })
      .attributeModifier(
        new ArkNodeModifier<DatePickerAttribute>(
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
export struct ArkTimePickerNode {
  @Prop @Watch('syncTime') node: ArkNode;
  @Prop isRtl: boolean = false;
  public host!: ArkHostBridge;
  @State private localTs: number = Date.now();

  aboutToAppear(): void {
    if (this.node.props.selectedTimestamp !== undefined) {
      this.localTs = this.node.props.selectedTimestamp;
    }
  }

  private syncTime(): void {
    if (this.node.props.selectedTimestamp !== undefined) {
      this.localTs = this.node.props.selectedTimestamp;
    }
  }

  private formatKey(): string {
    return this.node.props.timeFormat === 'hourMinuteSecond' ? 'hms' : 'hm';
  }

  build() {
    Column() {
      ForEach([this.formatKey()], (_k: string) => {
        TimePicker({
          selected: safeDate(
            this.node.props.selectedTimestamp !== undefined
              ? this.node.props.selectedTimestamp
              : this.localTs
          ),
          format:
            this.node.props.timeFormat === 'hourMinuteSecond'
              ? TimePickerFormat.HOUR_MINUTE_SECOND
              : TimePickerFormat.HOUR_MINUTE
        })
          .useMilitaryTime(this.node.props.useMilitaryTime !== false)
          .loop(this.node.props.loop !== false)
          .onChange((result: TimePickerResult) => {
            const base = safeDate(
              this.node.props.selectedTimestamp !== undefined
                ? this.node.props.selectedTimestamp
                : this.localTs
            );
            const h = result.hour !== undefined ? result.hour : base.getHours();
            const m = result.minute !== undefined ? result.minute : base.getMinutes();
            const s = result.second !== undefined ? result.second : base.getSeconds();
            base.setHours(h, m, s, 0);
            const ts = base.getTime();
            if (this.node.props.selectedTimestamp === undefined) {
              this.localTs = ts;
            }
            if (this.node.props.hasOnChange === true) {
              this.host.emit(this.node.id, 'onChange', new ArkTimePayload(h, m, s, ts));
            }
          })
          .attributeModifier(
            new ArkNodeModifier<TimePickerAttribute>(
              this.node.modifiers,
              this.node.id,
              this.host.emit,
              false,
              true,
              this.isRtl
            )
          )
          .animation(extractArkAnimation(this.node.modifiers))
      }, (k: string) => k)
    }
    .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
  }
}

@Component
export struct ArkCalendarPickerNode {
  @Prop @Watch('syncDate') node: ArkNode;
  @Prop isDark: boolean = false;
  @Prop isRtl: boolean = false;
  public host!: ArkHostBridge;
  @State private localTs: number = Date.now();

  aboutToAppear(): void {
    if (this.node.props.selectedTimestamp !== undefined) {
      this.localTs = this.node.props.selectedTimestamp;
    }
  }

  private syncDate(): void {
    if (this.node.props.selectedTimestamp !== undefined) {
      this.localTs = this.node.props.selectedTimestamp;
    }
  }

  build() {
    CalendarPicker({
      hintRadius: this.node.props.hintRadius !== undefined ? this.node.props.hintRadius : 16,
      selected: safeDate(
        this.node.props.selectedTimestamp !== undefined
          ? this.node.props.selectedTimestamp
          : this.localTs
      )
    })
      .edgeAlign(resolveCalendarAlign(this.node.props.edgeAlign))
      .textStyle({
        color:
          this.node.props.fontColor !== undefined
            ? this.node.props.fontColor
            : (this.isDark ? '#f5f5f7' : '#182431'),
        font: {
          size: this.node.props.fontSize !== undefined ? this.node.props.fontSize : 16,
          weight: FontWeight.Regular
        }
      })
      .onChange((value: Date) => {
        const ts = value.getTime();
        if (this.node.props.selectedTimestamp === undefined) {
          this.localTs = ts;
        }
        if (this.node.props.hasOnChange === true) {
          this.host.emit(this.node.id, 'onChange', ts);
        }
      })
      .attributeModifier(
        new ArkNodeModifier<CalendarPickerAttribute>(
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
