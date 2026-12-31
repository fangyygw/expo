import {
  CapsuleSegmentButtonV2,
  ColorMetrics,
  SegmentButtonV2ItemOptions,
  SegmentButtonV2Items,
  SymbolGlyphModifier,
  TabSegmentButtonV2
} from '@kit.ArkUI';
import { resourceManager } from '@kit.LocalizationKit';
import { RNComponentContext } from '@rnoh/react-native-openharmony';
import { emitExpoViewEvent } from '@expo-rnoh/expo-modules-core';
import { resolveSymbolResource } from './arkui/components/ArkDisplay';

class ControlOptions {
  public kind: string = '';
  public value: number = 0;
  public min: number = 0;
  public max: number = 1;
  public step?: number;
  public reverse?: boolean;
  public syncGeneration?: number;
  public label?: string;
  public glyph?: string;
  public tint?: string;
  public iconSize?: number;
  public choices?: string[];
  public disabled?: boolean;
  public is24Hour?: boolean;
  public trackTint?: string;
  public thumbTint?: string;
  public variant?: string;
  public mode?: string;
  public openGeneration?: number;
  public closeGeneration?: number;
  public disabledIndices?: number[];
  public menuJson?: string;
  public longPress?: boolean;
  public slotId?: string;
  public slotIds?: string[];
  public detents?: number[];
  public fitToContents?: boolean;
  public showDragBar?: boolean;
  public dismissOnBack?: boolean;
  public dismissOnOutside?: boolean;
  public dismissOnSwipe?: boolean;
  public cornerRadius?: number;
  public pageMargin?: number;
  public pageAnimated?: boolean;
  public offscreenPageLimit?: number;
  public appearance?: string;
}

class ControlEvent {
  public type: string;
  public data: Object;

  constructor(type: string, value: Object) {
    this.type = type;
    this.data = value;
  }
}

class MenuNode {
  public id: string = '';
  public title: string = '';
  public titleColor?: string;
  public glyph?: string;
  public imageColor?: string;
  public checked?: boolean;
  public destructive?: boolean;
  public disabled?: boolean;
  public displayInline?: boolean;
  public subactions?: MenuNode[];
}

class PageScrollPayload {
  public position: number = 0;
  public offset: number = 0;

  constructor(position: number, offset: number) {
    this.position = position;
    this.offset = offset;
  }
}

function safeResourceColor(color: string, fallback: string): ColorMetrics {
  try {
    return ColorMetrics.resourceColor(color);
  } catch (_error) {
    return ColorMetrics.resourceColor(fallback);
  }
}

@ComponentV2
struct SegmentedControlHost {
  @Param choicesJson: string = '[]';
  @Param selectedIndex: number = -1;
  @Param tint: string = '';
  @Param isDark: boolean = false;
  @Param disabled: boolean = false;
  @Event onSelect: (index: number) => void = (_index: number): void => {};
  private lastEmitted: number = -1;

  @Computed
  private get labels(): string[] {
    try {
      const parsed = JSON.parse(this.choicesJson) as string[];
      if (Array.isArray(parsed)) {
        return parsed;
      }
    } catch (_error) {
      // Fallback empty.
    }
    return [];
  }

  @Computed
  private get segmentItems(): SegmentButtonV2Items {
    const enabled = !this.disabled;
    const opts: SegmentButtonV2ItemOptions[] = this.labels.map((label: string): SegmentButtonV2ItemOptions => {
      const item: SegmentButtonV2ItemOptions = { text: label, enabled: enabled };
      return item;
    });
    return new SegmentButtonV2Items(opts);
  }

  private emitSelection(index: number): void {
    if (this.disabled || index < 0) {
      return;
    }
    if (index === this.selectedIndex && index === this.lastEmitted) {
      return;
    }
    this.lastEmitted = index;
    this.onSelect(index);
  }

  build() {
    if (this.labels.length < 2 || this.labels.length > 5) {
      Row({ space: 4 }) {
        ForEach(this.labels, (label: string, idx: number) => {
          Button(label, { type: ButtonType.Normal, stateEffect: true })
            .layoutWeight(1)
            .height(34)
            .borderRadius(8)
            .fontSize(13)
            .fontColor(
              idx === this.selectedIndex
                ? (this.tint.length > 0 ? '#ffffff' : (this.isDark ? '#ffffff' : '#111827'))
                : (this.isDark ? '#f3f4f6' : '#1f2937')
            )
            .backgroundColor(
              idx === this.selectedIndex
                ? (this.tint.length > 0 ? this.tint : (this.isDark ? '#48484a' : '#ffffff'))
                : Color.Transparent
            )
            .enabled(!this.disabled)
            .onClick(() => {
              this.emitSelection(idx);
            })
        }, (label: string, idx: number) => String(idx) + ':' + label)
      }
      .width('100%')
      .padding(3)
      .borderRadius(10)
      .backgroundColor(this.isDark ? '#2c2c2e' : '#e5e7eb')
    } else if (this.tint.length > 0) {
      CapsuleSegmentButtonV2({
        items: this.segmentItems,
        selectedIndex: this.selectedIndex >= 0 ? this.selectedIndex : undefined,
        $selectedIndex: (index: number) => {
          this.emitSelection(index);
        },
        buttonBackgroundBlurStyle: BlurStyle.NONE,
        buttonBackgroundColor: safeResourceColor(this.isDark ? '#ff2c2c2e' : '#ffe5e7eb', '#ffe5e7eb'),
        itemFontColor: safeResourceColor(this.isDark ? '#fff3f4f6' : '#ff1f2937', '#ff1f2937'),
        itemSelectedFontColor: safeResourceColor('#ffffffff', '#ffffffff'),
        itemSelectedBackgroundColor: safeResourceColor(this.tint, '#ff007aff'),
        onItemClicked: (index: number) => {
          this.emitSelection(index);
        }
      })
    } else {
      TabSegmentButtonV2({
        items: this.segmentItems,
        selectedIndex: this.selectedIndex >= 0 ? this.selectedIndex : undefined,
        $selectedIndex: (index: number) => {
          this.emitSelection(index);
        },
        buttonBackgroundBlurStyle: BlurStyle.NONE,
        buttonBackgroundColor: safeResourceColor(this.isDark ? '#ff2c2c2e' : '#ffe5e7eb', '#ffe5e7eb'),
        itemFontColor: safeResourceColor(this.isDark ? '#fff3f4f6' : '#ff1f2937', '#ff1f2937'),
        itemSelectedFontColor: safeResourceColor(this.isDark ? '#ffffffff' : '#ff111827', '#ff111827'),
        itemSelectedBackgroundColor: safeResourceColor(this.isDark ? '#ff48484a' : '#ffffffff', '#ffffffff'),
        onItemClicked: (index: number) => {
          this.emitSelection(index);
        }
      })
    }
  }
}

@Component
export struct ControlSurface {
  public ctx!: RNComponentContext;
  @Prop viewId: string = '';
  @Prop tag: number = 0;
  @Prop props: Record<string, Object> = {};
  @Prop @Watch('update') revision: number = 0;
  @State private options: ControlOptions = new ControlOptions();
  @State private character: string = '';
  @State private items: SelectOption[] = [];
  @State private segChoicesJson: string = '[]';
  @State private segSelectedIndex: number = -1;
  @State private segTint: string = '';
  @State private segIsDark: boolean = false;
  @State private segDisabled: boolean = false;
  @State private menuItems: MenuNode[] = [];
  @State private menuOpen: boolean = false;
  @State private sheetOpen: boolean = false;
  @State private slotTag: number = 0;
  @State private pageTags: number[] = [];
  @State private pageKeys: string[] = [];
  @State private containerWidthVp: number = 0;
  @State private lastPageIndex: number = 0;
  @State private resyncTick: number = 0;

  private swiperController: SwiperController = new SwiperController();
  private hostMounted: boolean = false;
  private disposed: boolean = false;
  private programmaticSheetClose: boolean = false;
  private sheetDismissedByUser: boolean = false;
  private lastOpenGen: number = 0;
  private lastCloseGen: number = 0;
  private lastSyncGen: number = 0;
  private dialogActive: boolean = false;
  private menuReportedOpen: boolean = false;
  private lastDetentIndex: number = -1;
  private lastDetentOpenGen: number = -1;
  private activeDetent: SheetSize | Length | undefined = undefined;
  private lastPagerOpenGen: number = -1;
  private isDraggingPage: boolean = false;
  private isAnimatingPage: boolean = false;
  private pagerAnimTimer: number = -1;
  private slotRetryTimer: number = -1;
  private slotRetryCount: number = 0;

  aboutToAppear(): void {
    this.disposed = false;
    this.update();
  }

  aboutToDisappear(): void {
    this.disposed = true;
    this.hostMounted = false;
    this.menuOpen = false;
    this.sheetOpen = false;
    this.dialogActive = false;
    this.menuReportedOpen = false;
    this.isDraggingPage = false;
    this.isAnimatingPage = false;
    this.programmaticSheetClose = false;
    this.sheetDismissedByUser = false;
    if (this.pagerAnimTimer !== -1) {
      clearTimeout(this.pagerAnimTimer);
      this.pagerAnimTimer = -1;
    }
    if (this.slotRetryTimer !== -1) {
      clearTimeout(this.slotRetryTimer);
      this.slotRetryTimer = -1;
    }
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

  private isDisabledIndex(index: number): boolean {
    const disabled = this.options.disabledIndices;
    if (!disabled || disabled.length === 0) {
      return false;
    }
    for (let i = 0; i < disabled.length; i++) {
      if (disabled[i] === index) {
        return true;
      }
    }
    return false;
  }

  private buttonAccent(): string {
    if (this.options.tint !== undefined && this.options.tint.length > 0) {
      return this.options.tint;
    }
    return this.options.appearance === 'dark' ? '#60a5fa' : '#007aff';
  }

  private resolveSymbol(glyph: string): string {
    if (glyph.length === 0) {
      return '';
    }
    try {
      const manager = resourceManager.getSystemResourceManager();
      const names: string[] = [glyph, 'ohos_' + glyph];
      for (let i = 0; i < names.length; i++) {
        try {
          const code = manager.getSymbolByName(names[i]);
          if (code > 0) {
            return String.fromCodePoint(code);
          }
        } catch (_error) {
          // Try the platform-prefixed spelling.
        }
      }
    } catch (_error) {
      // Ignore if system resource manager is unavailable.
    }
    return '';
  }

  private syncSegmented(): void {
    const choices = this.options.choices ?? [];
    const json = JSON.stringify(choices);
    if (this.segChoicesJson !== json) {
      this.segChoicesJson = json;
    }
    const raw = this.options.value;
    const nextIdx = (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 && raw < choices.length)
      ? Math.trunc(raw)
      : -1;
    if (this.segSelectedIndex !== nextIdx) {
      this.segSelectedIndex = nextIdx;
    }
    const nextTint = this.options.tint ?? '';
    if (this.segTint !== nextTint) {
      this.segTint = nextTint;
    }
    const nextDark = this.options.appearance === 'dark';
    if (this.segIsDark !== nextDark) {
      this.segIsDark = nextDark;
    }
    const nextDisabled = this.options.disabled === true;
    if (this.segDisabled !== nextDisabled) {
      this.segDisabled = nextDisabled;
    }
  }

  private resolveTagById(id: string): number {
    if (id.length === 0) {
      return 0;
    }
    const descriptor = this.ctx.descriptorRegistry.findDescriptorById(id);
    if (descriptor && descriptor.tag > 0) {
      return descriptor.tag;
    }
    return 0;
  }

  private scheduleSlotRetry(): void {
    if (this.slotRetryTimer !== -1 || this.slotRetryCount >= 25) {
      return;
    }
    this.slotRetryCount += 1;
    this.slotRetryTimer = setTimeout(() => {
      this.slotRetryTimer = -1;
      if (this.disposed) {
        return;
      }
      if (this.options.kind === 'pager') {
        this.syncPagerSlots();
      } else {
        this.syncSingleSlot();
      }
    }, 16);
  }

  private syncSingleSlot(): void {
    const id = this.options.slotId ?? '';
    if (id.length === 0) {
      if (this.slotTag !== 0) {
        this.slotTag = 0;
      }
      return;
    }
    const tag = this.resolveTagById(id);
    if (tag !== this.slotTag) {
      this.slotTag = tag;
    }
    if (tag === 0) {
      this.scheduleSlotRetry();
    } else {
      this.slotRetryCount = 0;
    }
  }

  private syncPagerSlots(): void {
    const ids = this.options.slotIds ?? [];
    const nextTags: number[] = [];
    const nextKeys: string[] = [];
    let missing = false;
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      const tag = this.resolveTagById(id);
      if (tag === 0) {
        missing = true;
      }
      nextTags.push(tag);
      nextKeys.push(id);
    }
    let changed = nextTags.length !== this.pageTags.length || nextKeys.length !== this.pageKeys.length;
    if (!changed) {
      for (let i = 0; i < nextTags.length; i++) {
        if (nextTags[i] !== this.pageTags[i] || nextKeys[i] !== this.pageKeys[i]) {
          changed = true;
          break;
        }
      }
    }
    if (changed) {
      this.pageTags = nextTags;
      this.pageKeys = nextKeys;
    }
    if (missing) {
      this.scheduleSlotRetry();
    } else {
      this.slotRetryCount = 0;
    }
    const gen = this.options.openGeneration ?? 0;
    if (nextTags.length > 0) {
      const target = this.safeIndex(nextTags.length);
      if (!this.hostMounted && this.lastPagerOpenGen === -1) {
        this.lastPageIndex = target;
      } else if (this.hostMounted && gen !== this.lastPagerOpenGen) {
        const isInitial = this.lastPagerOpenGen === -1;
        this.lastPagerOpenGen = gen;
        if (this.pagerAnimTimer !== -1) {
          clearTimeout(this.pagerAnimTimer);
          this.pagerAnimTimer = -1;
        }
        const animated = !isInitial && this.options.pageAnimated === true;
        if (animated && target !== this.lastPageIndex) {
          // Defer animated changeIndex until after the current ArkUI build pass so
          // Swiper.index(this.lastPageIndex) does not snap ahead of the transition.
          this.pagerAnimTimer = setTimeout(() => {
            this.pagerAnimTimer = -1;
            if (!this.disposed && this.hostMounted) {
              this.swiperController.changeIndex(target, true);
            }
          }, 0);
        } else {
          this.isAnimatingPage = false;
          this.lastPageIndex = target;
          if (!isInitial || target !== 0) {
            this.swiperController.changeIndex(target, false);
          }
        }
      }
    }
  }

  private openDateTimeDialog(): void {
    if (this.dialogActive || this.options.disabled === true) {
      return;
    }
    this.dialogActive = true;
    const mode = this.options.mode ?? 'date';
    const selected = this.safeDate(this.options.value, 2026);
    const is24Hour = this.options.is24Hour ?? true;
    const accent = this.options.tint;
    let settled = false;
    if (mode === 'time') {
      const timeOpts: TimePickerDialogOptions = {
        selected: selected,
        useMilitaryTime: is24Hour,
        onAccept: (result: TimePickerResult) => {
          settled = true;
          const next = new Date(selected.getTime());
          next.setHours(result.hour ?? next.getHours(), result.minute ?? next.getMinutes());
          this.emit('onValueChange', next.getTime());
        },
        onCancel: () => {
          settled = true;
          this.emit('onDismiss', true);
        },
        onDidDisappear: () => {
          this.dialogActive = false;
          if (!settled) {
            settled = true;
            this.emit('onDismiss', true);
          }
        }
      };
      if (accent !== undefined && accent.length > 0) {
        const textStyle: PickerTextStyle = { color: accent };
        timeOpts.selectedTextStyle = textStyle;
        const btnStyle: PickerDialogButtonStyle = { fontColor: accent };
        timeOpts.acceptButtonStyle = btnStyle;
      }
      try {
        this.getUIContext().showTimePickerDialog(timeOpts);
      } catch (_error) {
        this.dialogActive = false;
      }
      return;
    }
    const startDate = this.safeDate(this.options.min, 1900);
    let endDate = this.safeDate(this.options.max, 2100);
    if (endDate.getTime() < startDate.getTime()) {
      endDate = new Date(startDate.getTime());
    }
    const dateOpts: DatePickerDialogOptions = {
      start: startDate,
      end: endDate,
      selected: selected,
      showTime: mode === 'datetime',
      useMilitaryTime: is24Hour,
      onDateAccept: (date: Date) => {
        settled = true;
        if (mode === 'date') {
          const merged = new Date(date.getTime());
          merged.setHours(
            selected.getHours(),
            selected.getMinutes(),
            selected.getSeconds(),
            selected.getMilliseconds()
          );
          this.emit('onValueChange', merged.getTime());
        } else {
          this.emit('onValueChange', date.getTime());
        }
      },
      onCancel: () => {
        settled = true;
        this.emit('onDismiss', true);
      },
      onDidDisappear: () => {
        this.dialogActive = false;
        if (!settled) {
          settled = true;
          this.emit('onDismiss', true);
        }
      }
    };
    if (accent !== undefined && accent.length > 0) {
      const textStyle: PickerTextStyle = { color: accent };
      dateOpts.selectedTextStyle = textStyle;
      const btnStyle: PickerDialogButtonStyle = { fontColor: accent };
      dateOpts.acceptButtonStyle = btnStyle;
    }
    try {
      this.getUIContext().showDatePickerDialog(dateOpts);
    } catch (_error) {
      this.dialogActive = false;
    }
  }

  private openTextPickerDialog(): void {
    const choices = this.options.choices ?? [];
    if (choices.length === 0 || this.dialogActive || this.options.disabled === true) {
      return;
    }
    this.dialogActive = true;
    const initial = this.safeIndex(choices.length);
    const pickerOpts: TextPickerDialogOptions = {
      range: choices,
      selected: initial,
      canLoop: false,
      onAccept: (result: TextPickerResult) => {
        if (typeof result.index === 'number') {
          if (!this.isDisabledIndex(result.index)) {
            this.emit('onValueChange', result.index);
          }
        }
      },
      onDidDisappear: () => {
        this.dialogActive = false;
      }
    };
    try {
      this.getUIContext().showTextPickerDialog(pickerOpts);
    } catch (_error) {
      this.dialogActive = false;
    }
  }

  private resolveDetentValue(fraction: number, screenHeightVp: number): SheetSize | Length {
    if (fraction < 0) {
      return SheetSize.FIT_CONTENT;
    }
    if (fraction >= 0.95) {
      return SheetSize.LARGE;
    }
    return Math.round(fraction * screenHeightVp);
  }

  private syncSheet(): void {
    const shouldOpen = this.options.value === 1;
    const screenHeightVp = Math.max(1, px2vp(this.ctx.getDisplayMetrics().windowPhysicalPixels.height));
    const rawDetents = this.options.detents ?? [];
    const openGen = this.options.openGeneration ?? 0;
    if (!shouldOpen) {
      this.sheetDismissedByUser = false;
    }
    if (openGen !== this.lastDetentOpenGen) {
      this.lastDetentOpenGen = openGen;
      this.sheetDismissedByUser = false;
      if (this.options.fitToContents !== true && rawDetents.length > 1) {
        const idx = typeof this.options.step === 'number' && Number.isFinite(this.options.step)
          ? Math.max(0, Math.min(Math.min(3, rawDetents.length) - 1, Math.trunc(this.options.step)))
          : 0;
        this.activeDetent = this.resolveDetentValue(rawDetents[idx], screenHeightVp);
      } else {
        this.activeDetent = undefined;
      }
    }
    if (!this.hostMounted) {
      return;
    }
    if (shouldOpen && !this.sheetOpen && !this.sheetDismissedByUser) {
      this.programmaticSheetClose = false;
      this.lastDetentIndex = -1;
      this.sheetOpen = true;
    } else if (!shouldOpen && this.sheetOpen) {
      this.programmaticSheetClose = true;
      this.sheetOpen = false;
    }
  }

  private buildSheetOptions(): SheetOptions {
    const screenHeightVp = Math.max(1, px2vp(this.ctx.getDisplayMetrics().windowPhysicalPixels.height));
    const rawDetents = this.options.detents ?? [];
    const isFit = this.options.fitToContents === true || (rawDetents.length === 1 && rawDetents[0] < 0);
    const bgColor = (this.options.tint !== undefined && this.options.tint.length > 0)
      ? this.options.tint
      : (this.options.appearance === 'dark' ? '#181818' : '#ffffff');
    const scrimColor = (this.options.trackTint !== undefined && this.options.trackTint.length > 0)
      ? this.options.trackTint
      : '#66000000';
    const initialIdx = typeof this.options.step === 'number' && Number.isFinite(this.options.step) && rawDetents.length > 0
      ? Math.max(0, Math.min(rawDetents.length - 1, Math.trunc(this.options.step)))
      : 0;

    const sheetOpts: SheetOptions = {
      preferType: SheetType.BOTTOM,
      showClose: false,
      dragBar: this.options.showDragBar !== false,
      backgroundColor: bgColor,
      maskColor: scrimColor,
      onAppear: () => {
        if (this.lastDetentIndex !== initialIdx && rawDetents.length > 0) {
          this.lastDetentIndex = initialIdx;
          this.emit('onValueChange', initialIdx);
        }
      },
      onDisappear: () => {
        const wasProgrammatic = this.programmaticSheetClose;
        this.programmaticSheetClose = false;
        this.sheetOpen = false;
        this.lastDetentIndex = -1;
        if (!wasProgrammatic) {
          this.sheetDismissedByUser = true;
          this.emit('onDismiss', true);
        }
      },
      onWillDismiss: (dismissAction: DismissSheetAction) => {
        const reason = dismissAction.reason;
        if (reason === DismissReason.PRESS_BACK && this.options.dismissOnBack === false) {
          return;
        }
        if (reason === DismissReason.TOUCH_OUTSIDE && this.options.dismissOnOutside === false) {
          return;
        }
        if (
          (reason === DismissReason.SLIDE_DOWN || reason === DismissReason.SLIDE) &&
          this.options.dismissOnSwipe === false
        ) {
          return;
        }
        this.sheetDismissedByUser = true;
        dismissAction.dismiss();
      },
      onWillSpringBackWhenDismiss: (springBackAction: SpringBackAction) => {
        if (this.options.dismissOnSwipe === false) {
          springBackAction.springBack();
        }
      },
      onDetentsDidChange: (detentHeight: number) => {
        if (rawDetents.length === 0) {
          return;
        }
        const vpHeight = px2vp(detentHeight);
        let bestIndex = 0;
        let bestDiff = Number.MAX_VALUE;
        const count = Math.min(3, rawDetents.length);
        for (let i = 0; i < count; i++) {
          const frac = rawDetents[i];
          const target = frac < 0 ? vpHeight : frac * screenHeightVp;
          const diff = Math.abs(target - vpHeight);
          if (diff < bestDiff) {
            bestDiff = diff;
            bestIndex = i;
          }
        }
        if (bestIndex !== this.lastDetentIndex) {
          this.lastDetentIndex = bestIndex;
          if (this.options.fitToContents !== true && rawDetents.length > 1) {
            this.activeDetent = this.resolveDetentValue(rawDetents[bestIndex], screenHeightVp);
          }
          this.emit('onValueChange', bestIndex);
        }
      }
    };

    if (typeof this.options.cornerRadius === 'number' && this.options.cornerRadius >= 0) {
      const radius: BorderRadiuses = {
        topLeft: this.options.cornerRadius,
        topRight: this.options.cornerRadius
      };
      sheetOpts.radius = radius;
    }

    if (isFit) {
      sheetOpts.height = SheetSize.FIT_CONTENT;
    } else if (rawDetents.length === 1) {
      sheetOpts.height = this.resolveDetentValue(rawDetents[0], screenHeightVp);
    } else if (rawDetents.length === 2) {
      sheetOpts.detents = [
        this.resolveDetentValue(rawDetents[0], screenHeightVp),
        this.resolveDetentValue(rawDetents[1], screenHeightVp)
      ];
      if (this.activeDetent !== undefined) {
        sheetOpts.detentSelection = this.activeDetent;
      }
    } else if (rawDetents.length >= 3) {
      sheetOpts.detents = [
        this.resolveDetentValue(rawDetents[0], screenHeightVp),
        this.resolveDetentValue(rawDetents[1], screenHeightVp),
        this.resolveDetentValue(rawDetents[2], screenHeightVp)
      ];
      if (this.activeDetent !== undefined) {
        sheetOpts.detentSelection = this.activeDetent;
      }
    } else {
      sheetOpts.height = SheetSize.FIT_CONTENT;
    }
    return sheetOpts;
  }

  private handleHostAppear(): void {
    this.hostMounted = true;
    const kind = this.options.kind;
    if (kind === 'datetimeDialog') {
      const gen = this.options.openGeneration ?? 0;
      if (gen > this.lastOpenGen) {
        this.lastOpenGen = gen;
        this.openDateTimeDialog();
      }
    } else if (kind === 'picker') {
      const gen = this.options.openGeneration ?? 0;
      if (gen > this.lastOpenGen) {
        this.lastOpenGen = gen;
        this.openTextPickerDialog();
      }
    } else if (kind === 'menu') {
      const gen = this.options.openGeneration ?? 0;
      if (gen > this.lastOpenGen) {
        this.lastOpenGen = gen;
        this.menuOpen = true;
      }
    } else if (kind === 'sheet') {
      this.syncSingleSlot();
      this.syncSheet();
    } else if (kind === 'button') {
      this.syncSingleSlot();
    } else if (kind === 'pager') {
      this.syncPagerSlots();
    }
  }

  private update(): void {
    const parsed = (this.props as Object) as ControlOptions;
    this.options = parsed !== null && parsed !== undefined ? parsed : new ControlOptions();
    const kind = this.options.kind;
    if (kind === 'picker') {
      this.items = (this.options.choices ?? []).map((label: string): SelectOption => {
        const option: SelectOption = { value: label };
        return option;
      });
      const openGen = this.options.openGeneration ?? 0;
      const closeGen = this.options.closeGeneration ?? 0;
      const syncGen = this.options.syncGeneration ?? 0;
      if (this.hostMounted && openGen > this.lastOpenGen) {
        this.lastOpenGen = openGen;
        this.openTextPickerDialog();
      }
      if (closeGen > this.lastCloseGen) {
        this.lastCloseGen = closeGen;
        try {
          this.getUIContext().getFocusController().clearFocus();
        } catch (_error) {
          // Ignore if focus controller unavailable.
        }
        this.resyncTick += 1;
      }
      if (syncGen !== this.lastSyncGen) {
        this.lastSyncGen = syncGen;
        this.resyncTick += 1;
      }
    } else if (kind === 'slider') {
      const syncGen = this.options.syncGeneration ?? 0;
      if (syncGen !== this.lastSyncGen) {
        this.lastSyncGen = syncGen;
        this.resyncTick += 1;
      }
    } else if (kind === 'icon') {
      this.character = this.resolveSymbol(this.options.glyph ?? '');
    } else if (kind === 'segmented') {
      this.syncSegmented();
    } else if (kind === 'datetimeDialog') {
      const openGen = this.options.openGeneration ?? 0;
      if (this.hostMounted && openGen > this.lastOpenGen) {
        this.lastOpenGen = openGen;
        this.openDateTimeDialog();
      }
    } else if (kind === 'menu') {
      try {
        const raw = this.options.menuJson ?? '[]';
        const parsed = JSON.parse(raw) as MenuNode[];
        this.menuItems = Array.isArray(parsed) ? parsed : [];
      } catch (_error) {
        this.menuItems = [];
      }
      const openGen = this.options.openGeneration ?? 0;
      const closeGen = this.options.closeGeneration ?? 0;
      if (this.hostMounted && openGen > this.lastOpenGen) {
        this.lastOpenGen = openGen;
        this.menuOpen = true;
      }
      if (closeGen > this.lastCloseGen) {
        this.lastCloseGen = closeGen;
        this.menuOpen = false;
      }
    } else if (kind === 'button') {
      this.syncSingleSlot();
    } else if (kind === 'sheet') {
      this.syncSingleSlot();
      this.syncSheet();
    } else if (kind === 'pager') {
      this.syncPagerSlots();
    }
  }

  private emit(type: string, value: Object): void {
    if (this.disposed) {
      return;
    }
    emitExpoViewEvent(this.ctx, this.tag, this.viewId, type, value);
  }

  private handleMenuItemClick(item: MenuNode): void {
    if (item.disabled === true) {
      return;
    }
    if (item.subactions && item.subactions.length > 0) {
      return;
    }
    this.emit('onPress', item.id.length > 0 ? item.id : item.title);
    this.menuOpen = false;
  }

  private menuItemColor(item: MenuNode): ResourceColor {
    if (item.titleColor !== undefined && item.titleColor.length > 0) {
      return item.titleColor;
    }
    if (item.destructive === true) {
      return '#d32f2f';
    }
    return this.options.appearance === 'dark' ? '#f5f5f7' : '#171717';
  }

  private menuEntryKey(item: MenuNode, index: number): string {
    const subLen = item.subactions ? item.subactions.length : 0;
    return (
      (item.id.length > 0 ? item.id : item.title) +
      '_' +
      String(index) +
      '|' +
      item.title +
      '|' +
      (item.glyph ?? '') +
      '|' +
      (item.checked === true ? '1' : '0') +
      '|' +
      (item.destructive === true ? '1' : '0') +
      '|' +
      (item.disabled === true ? '1' : '0') +
      '|' +
      (item.displayInline === true ? '1' : '0') +
      '|' +
      String(subLen)
    );
  }

  private buildCommunityMenuItemOpts(item: MenuNode, withSubmenu: boolean): MenuItemOptions {
    const opts: MenuItemOptions = { content: item.title };
    if (item.glyph !== undefined && item.glyph.length > 0) {
      const symRes = resolveSymbolResource(item.glyph);
      if (symRes !== undefined) {
        const mod = new SymbolGlyphModifier(symRes);
        const iconColor =
          item.imageColor !== undefined && item.imageColor.length > 0
            ? item.imageColor
            : this.menuItemColor(item);
        mod.fontColor([iconColor]);
        mod.fontSize(18);
        opts.symbolStartIcon = mod;
      } else {
        opts.startIcon = item.glyph;
      }
    }
    if (withSubmenu) {
      opts.builder = () => {
        this.buildSubmenu(item.subactions ?? []);
      };
    }
    return opts;
  }

  @Builder
  private buildMenuItemLeaf(item: MenuNode, parentDisabled: boolean = false) {
    if (item.subactions && item.subactions.length > 0) {
      MenuItem(this.buildCommunityMenuItemOpts(item, true))
        .selected(item.checked === true)
        .selectIcon(item.checked === true)
        .contentFontColor(this.menuItemColor(item))
        .enabled(!parentDisabled && item.disabled !== true)
    } else {
      MenuItem(this.buildCommunityMenuItemOpts(item, false))
        .selected(item.checked === true)
        .selectIcon(item.checked === true)
        .contentFontColor(this.menuItemColor(item))
        .enabled(!parentDisabled && item.disabled !== true)
        .onClick(() => {
          if (!parentDisabled) {
            this.handleMenuItemClick(item);
          }
        })
    }
  }

  @Builder
  private buildMenuEntries(nodes: MenuNode[], parentDisabled: boolean = false) {
    ForEach(nodes, (item: MenuNode) => {
      if (item.subactions && item.subactions.length > 0 && item.displayInline === true) {
        MenuItemGroup({ header: item.title.length > 0 ? item.title : undefined }) {
          this.buildMenuEntries(item.subactions, parentDisabled || item.disabled === true)
        }
      } else {
        this.buildMenuItemLeaf(item, parentDisabled)
      }
    }, (item: MenuNode, index: number) => this.menuEntryKey(item, index))
  }

  @Builder
  private buildSubmenu(nodes: MenuNode[]) {
    Menu() {
      this.buildMenuEntries(nodes)
    }
    .backgroundColor(this.options.appearance === 'dark' ? '#1c1c1e' : '#ffffff')
  }

  @Builder
  private buildRootMenu() {
    Menu() {
      if (this.options.label !== undefined && this.options.label.length > 0) {
        MenuItemGroup({ header: this.options.label }) {
          this.buildMenuEntries(this.menuItems)
        }
      } else {
        this.buildMenuEntries(this.menuItems)
      }
    }
    .backgroundColor(this.options.appearance === 'dark' ? '#1c1c1e' : '#ffffff')
  }

  private buildMenuOptions(): MenuOptions {
    const opts: MenuOptions = {
      placement: Placement.BottomLeft,
      onAppear: () => {
        if (!this.menuReportedOpen) {
          this.menuReportedOpen = true;
          this.emit('onOpen', true);
        }
      },
      onDisappear: () => {
        if (this.menuOpen) {
          this.menuOpen = false;
        }
        if (this.menuReportedOpen) {
          this.menuReportedOpen = false;
          this.emit('onClose', true);
        }
      }
    };
    return opts;
  }

  @Builder
  private sheetContentBuilder() {
    Column() {
      if (this.slotTag > 0) {
        ContentSlot(this.ctx.getContentForTag(this.slotTag))
      }
    }
    .width('100%')
    .onTouch((event: TouchEvent) => {
      if (this.slotTag > 0) {
        this.ctx.rnInstance.postTouchEventMessageToCpp(this.slotTag, event);
      }
    })
  }

  @Builder
  private buildButtonBody() {
    if (this.slotTag > 0) {
      Button({ stateEffect: true }) {
        Stack({ alignContent: Alignment.TopStart }) {
          ContentSlot(this.ctx.getContentForTag(this.slotTag))
        }
        .width('100%')
        .height('100%')
      }
      .buttonStyle(
        this.options.variant === 'text'
          ? ButtonStyleMode.TEXTUAL
          : (this.options.variant === 'outlined' ? ButtonStyleMode.NORMAL : ButtonStyleMode.EMPHASIZED)
      )
      .backgroundColor(
        this.options.variant === 'outlined' || this.options.variant === 'text'
          ? Color.Transparent
          : (this.options.tint !== undefined && this.options.tint.length > 0 ? this.options.tint : undefined)
      )
      .borderWidth(this.options.variant === 'outlined' ? 1 : 0)
      .borderColor(this.options.variant === 'outlined' ? this.buttonAccent() : Color.Transparent)
      .onClick(() => this.emit('onPress', true))
      .layoutWeight(1)
      .height('100%')
    } else if (this.options.variant === 'outlined') {
      Button(this.options.label ?? '', { stateEffect: true })
        .buttonStyle(ButtonStyleMode.NORMAL)
        .backgroundColor(Color.Transparent)
        .borderWidth(1)
        .borderColor(this.buttonAccent())
        .fontColor(this.buttonAccent())
        .onClick(() => this.emit('onPress', true))
        .layoutWeight(1)
    } else if (this.options.variant === 'text') {
      Button(this.options.label ?? '', { stateEffect: true })
        .buttonStyle(ButtonStyleMode.TEXTUAL)
        .fontColor(this.buttonAccent())
        .onClick(() => this.emit('onPress', true))
        .layoutWeight(1)
    } else if (this.options.tint !== undefined && this.options.tint.length > 0) {
      Button(this.options.label ?? '', { stateEffect: true })
        .buttonStyle(ButtonStyleMode.EMPHASIZED)
        .backgroundColor(this.options.tint)
        .fontColor('#ffffff')
        .onClick(() => this.emit('onPress', true))
        .layoutWeight(1)
    } else {
      Button(this.options.label ?? '', { stateEffect: true })
        .buttonStyle(ButtonStyleMode.EMPHASIZED)
        .onClick(() => this.emit('onPress', true))
        .layoutWeight(1)
    }
  }

  build() {
    if (this.options.kind === 'slot') {
      Stack()
        .width(0)
        .height(0)
        .hitTestBehavior(HitTestMode.None)
    } else if (this.options.kind === 'datetimeDialog') {
      Stack()
        .width(0)
        .height(0)
        .hitTestBehavior(HitTestMode.None)
        .onAppear(() => this.handleHostAppear())
    } else if (this.options.kind === 'sheet') {
      Stack()
        .width(0)
        .height(0)
        .hitTestBehavior(HitTestMode.None)
        .onAppear(() => this.handleHostAppear())
        .bindSheet($$this.sheetOpen, this.sheetContentBuilder(), this.buildSheetOptions())
    } else if (this.options.kind === 'menu') {
      Stack()
        .width('100%')
        .height('100%')
        .hitTestBehavior(HitTestMode.None)
        .onAppear(() => this.handleHostAppear())
        .bindMenu(this.menuOpen, this.buildRootMenu(), this.buildMenuOptions())
    } else if (this.options.kind === 'pager') {
      Swiper(this.swiperController) {
        ForEach(this.pageTags, (pageTag: number, index: number) => {
          Stack() {
            if (pageTag > 0) {
              ContentSlot(this.ctx.getContentForTag(pageTag))
            }
          }
          .width('100%')
          .height('100%')
          .onTouch((event: TouchEvent) => {
            if (pageTag > 0) {
              this.ctx.rnInstance.postTouchEventMessageToCpp(pageTag, event);
            }
          })
        }, (pageTag: number, index: number) =>
          (index < this.pageKeys.length ? this.pageKeys[index] : String(index)) + '_' + String(pageTag)
        )
      }
      .index(this.lastPageIndex)
      .loop(false)
      .indicator(false)
      .itemSpace(this.options.pageMargin ?? 0)
      .disableSwipe(this.options.disabled === true)
      .cachedCount(
        typeof this.options.offscreenPageLimit === 'number' && this.options.offscreenPageLimit >= 0
          ? Math.max(1, Math.trunc(this.options.offscreenPageLimit))
          : 1
      )
      .direction(this.options.mode === 'rtl' ? Direction.Rtl : Direction.Ltr)
      .onAreaChange((_oldArea: Area, newArea: Area) => {
        if (typeof newArea.width === 'number' && newArea.width > 0) {
          this.containerWidthVp = newArea.width;
        }
      })
      .onGestureSwipe((index: number, extraInfo: SwiperAnimationEvent) => {
        if (!this.isDraggingPage) {
          this.isDraggingPage = true;
          this.emit('onPageScrollStateChanged', 'dragging');
        }
        const widthVp = this.containerWidthVp > 0 ? this.containerWidthVp : 1;
        const signedOffset = this.options.mode === 'rtl' ? -extraInfo.currentOffset : extraInfo.currentOffset;
        const rawProgress = index - signedOffset / widthVp;
        const maxIdx = Math.max(0, this.pageTags.length - 1);
        const clamped = Math.max(0, Math.min(maxIdx, rawProgress));
        const pos = Math.floor(clamped);
        this.emit('onPageScroll', new PageScrollPayload(pos, clamped - pos));
      })
      .onContentDidScroll((selectedIndex: number, index: number, position: number, _mainAxisLength: number) => {
        if (index !== selectedIndex) {
          return;
        }
        const signedPos = this.options.mode === 'rtl' ? -position : position;
        const rawProgress = selectedIndex - signedPos;
        const maxIdx = Math.max(0, this.pageTags.length - 1);
        const clamped = Math.max(0, Math.min(maxIdx, rawProgress));
        const pos = Math.floor(clamped);
        this.emit('onPageScroll', new PageScrollPayload(pos, clamped - pos));
      })
      .onAnimationStart((_index: number, _targetIndex: number, _extraInfo: SwiperAnimationEvent) => {
        this.isDraggingPage = false;
        this.isAnimatingPage = true;
        this.emit('onPageScrollStateChanged', 'settling');
      })
      .onAnimationEnd((index: number, _extraInfo: SwiperAnimationEvent) => {
        this.isDraggingPage = false;
        this.isAnimatingPage = false;
        this.lastPageIndex = index;
        this.emit('onPageScroll', new PageScrollPayload(index, 0));
        this.emit('onPageScrollStateChanged', 'idle');
      })
      .onChange((index: number) => {
        if (!this.isAnimatingPage) {
          this.lastPageIndex = index;
        }
        this.emit('onValueChange', index);
      })
      .onAppear(() => this.handleHostAppear())
      .width('100%')
      .height('100%')
    } else {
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
              if (typeof index === 'number' && index !== this.safeIndex(this.options.choices?.length ?? 0)) {
                this.emit('onValueChange', index);
              }
            })
            .layoutWeight(1)
            .height('100%')
        } else if (this.options.kind === 'picker') {
          ForEach([this.resyncTick], (_t: number) => {
            Select(this.items)
              .selected(this.safeIndex(this.items.length))
              .value(this.options.label ?? '')
              .fontColor(this.options.appearance === 'dark' ? '#f5f5f7' : '#182431')
              .optionFontColor(this.options.appearance === 'dark' ? '#f5f5f7' : '#182431')
              .onSelect((index: number) => {
                if (this.isDisabledIndex(index)) {
                  this.resyncTick += 1;
                  return;
                }
                this.emit('onValueChange', index);
              })
              .onAppear(() => this.handleHostAppear())
              .layoutWeight(1)
          }, (t: number) => 'p_' + String(t))
        } else if (this.options.kind === 'segmented') {
          if (this.segChoicesJson !== '[]') {
            SegmentedControlHost({
              choicesJson: this.segChoicesJson,
              selectedIndex: this.segSelectedIndex,
              tint: this.segTint,
              isDark: this.segIsDark,
              disabled: this.segDisabled,
              onSelect: (index: number) => {
                if (!this.segDisabled) {
                  this.emit('onValueChange', index);
                }
              }
            })
          }
        } else if (this.options.kind === 'date') {
          DatePicker({
            start: this.safeDate(this.options.min, 1900),
            end: this.safeDate(this.options.max, 2100),
            selected: this.safeDate(this.options.value, 2026)
          })
            .selectedTextStyle({
              color:
                this.options.tint !== undefined && this.options.tint.length > 0
                  ? this.options.tint
                  : (this.options.appearance === 'dark' ? '#60a5fa' : '#007aff')
            })
            .textStyle({
              color: this.options.appearance === 'dark' ? '#e5e7eb' : '#182431'
            })
            .onDateChange((date: Date) => this.emit('onValueChange', date.getTime()))
            .width('100%')
            .height('100%')
        } else if (this.options.kind === 'time') {
          TimePicker({ selected: this.safeDate(this.options.value, 2026) })
            .useMilitaryTime(this.options.is24Hour ?? true)
            .selectedTextStyle({
              color:
                this.options.tint !== undefined && this.options.tint.length > 0
                  ? this.options.tint
                  : (this.options.appearance === 'dark' ? '#60a5fa' : '#007aff')
            })
            .textStyle({
              color: this.options.appearance === 'dark' ? '#e5e7eb' : '#182431'
            })
            .onChange((time: TimePickerResult) => {
              const date = this.safeDate(this.options.value, 2026);
              date.setHours(time.hour ?? date.getHours(), time.minute ?? date.getMinutes());
              this.emit('onValueChange', date.getTime());
            })
            .width('100%')
            .height('100%')
        } else if (this.options.kind === 'button') {
          this.buildButtonBody()
        } else if (this.options.kind === 'slider') {
          ForEach([this.resyncTick], (_t: number) => {
            Slider({
              value: this.safeSliderValue(),
              min: this.safeSliderMin(),
              max: this.safeSliderMax(),
              step: this.options.step,
              reverse: this.options.reverse === true
            })
              .selectedColor(this.options.tint)
              .trackColor(this.options.trackTint)
              .blockColor(this.options.thumbTint)
              .onChange((value: number) => this.emit('onValueChange', value))
              .layoutWeight(1)
          }, (t: number) => 's_' + String(t))
        } else if (this.options.kind === 'switch' || this.options.kind === 'checkbox') {
          if (this.options.kind === 'switch') {
            if (this.options.tint !== undefined && this.options.tint.length > 0) {
              Toggle({ type: ToggleType.Switch, isOn: this.options.value === 1 })
                .selectedColor(this.options.tint)
                .onChange((value: boolean) => {
                  if (value !== (this.options.value === 1)) {
                    this.emit('onValueChange', value);
                  }
                })
            } else {
              Toggle({ type: ToggleType.Switch, isOn: this.options.value === 1 })
                .onChange((value: boolean) => {
                  if (value !== (this.options.value === 1)) {
                    this.emit('onValueChange', value);
                  }
                })
            }
          } else if (this.options.kind === 'checkbox') {
            if (this.options.tint !== undefined && this.options.tint.length > 0) {
              Checkbox()
                .select(this.options.value === 1)
                .selectedColor(this.options.tint)
                .onChange((value: boolean) => {
                  if (value !== (this.options.value === 1)) {
                    this.emit('onValueChange', value);
                  }
                })
            } else {
              Checkbox()
                .select(this.options.value === 1)
                .onChange((value: boolean) => {
                  if (value !== (this.options.value === 1)) {
                    this.emit('onValueChange', value);
                  }
                })
            }
          }
          if (this.options.label) {
            if (this.options.trackTint !== undefined && this.options.trackTint.length > 0) {
              Text(this.options.label)
                .fontColor(this.options.trackTint)
                .layoutWeight(1)
            } else {
              Text(this.options.label).layoutWeight(1)
            }
          }
        }
      }
      .enabled(!this.options.disabled)
      .opacity(this.options.disabled === true ? 0.45 : 1)
      .width('100%')
      .height('100%')
    }
  }
}
