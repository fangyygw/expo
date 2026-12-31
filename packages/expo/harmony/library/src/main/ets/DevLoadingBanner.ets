import { common } from '@kit.AbilityKit';
import { window } from '@kit.ArkUI';
import { RNOHCoreContext, SafeAreaInsets } from '@rnoh/react-native-openharmony';

const DEFAULT_BG_COLOR: string = '#1C1C1E';
const DEFAULT_TEXT_COLOR: string = '#FFFFFF';
const ACCENT_PROGRESS_COLOR: string = '#0A84FF';
const TRACK_PROGRESS_COLOR: string = '#33FFFFFF';

export interface ParsedDevLoadingMessage {
  text: string;
  progress: number;
  hasProgress: boolean;
}

function toOpaqueHexColor(colorInt: number | undefined, fallback: string, forceOpaque: boolean): string {
  if (colorInt === undefined || !Number.isFinite(colorInt)) {
    return fallback;
  }
  const unsigned = colorInt >>> 0;
  let alpha = (unsigned >>> 24) & 0xff;
  const red = (unsigned >>> 16) & 0xff;
  const green = (unsigned >>> 8) & 0xff;
  const blue = unsigned & 0xff;
  if (forceOpaque || alpha === 0) {
    alpha = 0xff;
  }
  const hex = (v: number): string => v.toString(16).padStart(2, '0');
  return '#' + hex(alpha) + hex(red) + hex(green) + hex(blue);
}

export function formatServerLabel(url: string): string {
  const trimmed = url.trim();
  const match = new RegExp('^https?://([^/?#]+)').exec(trimmed);
  if (match && match[1]) {
    return match[1];
  }
  return trimmed;
}

export function parseDevLoadingMessage(rawMessage: string): ParsedDevLoadingMessage {
  let text = rawMessage.trim();
  let progress = -1;
  let hasProgress = false;

  const richPctMatch = new RegExp('\\s*\\(([^()%]+%)\\s*(?:·\\s*([^()]+))?\\)\\s*$').exec(text);
  if (richPctMatch && richPctMatch[1]) {
    const rawPct = richPctMatch[1].replace('%', '').trim();
    const numeric = Number.parseFloat(rawPct);
    const detail = richPctMatch[2] ? richPctMatch[2].trim() : '';
    text = text.slice(0, richPctMatch.index).trim();
    if (Number.isFinite(numeric) && numeric >= 0 && numeric <= 100) {
      progress = Math.round(numeric);
      hasProgress = true;
    }
    if (detail.length > 0) {
      text = text + ' · ' + detail;
    }
  }

  const loadingPrefix = 'Loading from ';
  if (text.startsWith(loadingPrefix)) {
    const rest = text.slice(loadingPrefix.length).trim();
    const hasEllipsis = rest.endsWith('...');
    const cleaned = hasEllipsis ? rest.slice(0, rest.length - 3).trim() : rest;
    const shortHost = formatServerLabel(cleaned);
    if (shortHost.length > 0) {
      text = loadingPrefix + shortHost + (hasProgress ? '' : '...');
    }
  }

  return {
    text: text,
    progress: progress,
    hasProgress: hasProgress
  };
}

@Component
export struct DevLoadingBanner {
  @Prop @Watch('onMessageChanged') rawMessage: string = '';
  @Prop textColorInt: number | undefined = undefined;
  @Prop bgColorInt: number | undefined = undefined;

  @State private displayText: string = '';
  @State private progress: number = 0;
  @State private hasProgress: boolean = false;
  @State private topInset: number = 0;
  @State private pulseOffset: number = -40;

  private safeAreaUnsubscribe: (() => void) | null = null;
  private pulseTimer: number = -1;

  private getRNOHContext(): RNOHCoreContext | undefined {
    return AppStorage.get<RNOHCoreContext>('RNOHCoreContext');
  }

  private onMessageChanged(): void {
    if (this.rawMessage.length === 0) {
      this.displayText = '';
      this.progress = 0;
      this.hasProgress = false;
      this.stopPulse();
      return;
    }
    const parsed = parseDevLoadingMessage(this.rawMessage);
    this.displayText = parsed.text;
    this.hasProgress = parsed.hasProgress;
    this.progress = parsed.hasProgress ? parsed.progress : 0;
    if (!parsed.hasProgress) {
      this.startPulse();
    } else {
      this.stopPulse();
    }
  }

  private startPulse(): void {
    if (this.pulseTimer !== -1) {
      return;
    }
    this.pulseOffset = -35;
    this.runPulseStep();
    this.pulseTimer = setInterval(() => {
      this.runPulseStep();
    }, 1050);
  }

  private runPulseStep(): void {
    this.pulseOffset = -35;
    try {
      this.getUIContext().animateTo({ duration: 950, curve: Curve.EaseInOut }, () => {
        this.pulseOffset = 100;
      });
    } catch (_error) {
      // Ignore animation failures if context is detaching.
    }
  }

  private stopPulse(): void {
    if (this.pulseTimer !== -1) {
      clearInterval(this.pulseTimer);
      this.pulseTimer = -1;
    }
  }

  private resolveTopInset(): void {
    const rnoh = this.getRNOHContext();
    if (rnoh !== undefined && rnoh.safeAreaInsetsProvider !== undefined) {
      const current: SafeAreaInsets = rnoh.safeAreaInsetsProvider.safeAreaInsets;
      if (current.top > 0) {
        this.topInset = current.top;
      }
      this.safeAreaUnsubscribe = rnoh.safeAreaInsetsProvider.eventEmitter.subscribe(
        'SAFE_AREA_INSETS_CHANGE',
        (insets: SafeAreaInsets) => {
          if (insets.top >= 0) {
            this.topInset = insets.top;
          }
        }
      );
    }

    const hostCtx = this.getUIContext().getHostContext() as common.UIAbilityContext | undefined;
    if (!hostCtx) {
      return;
    }
    window.getLastWindow(hostCtx).then((win: window.Window) => {
      try {
        const sysArea = win.getWindowAvoidArea(window.AvoidAreaType.TYPE_SYSTEM);
        const topVp = this.getUIContext().px2vp(sysArea.topRect.height);
        if (topVp > 0) {
          this.topInset = topVp;
        }
      } catch (_error) {
        // Ignore avoid-area lookup failures.
      }
    }).catch(() => {
      // Ignore window lookup failures.
    });
  }

  aboutToAppear(): void {
    this.resolveTopInset();
    this.onMessageChanged();
  }

  aboutToDisappear(): void {
    this.stopPulse();
    if (this.safeAreaUnsubscribe !== null) {
      this.safeAreaUnsubscribe();
      this.safeAreaUnsubscribe = null;
    }
  }

  build() {
    if (this.displayText.length > 0) {
      Column() {
        Row({ space: 8 }) {
          LoadingProgress()
            .width(15)
            .height(15)
            .color(toOpaqueHexColor(this.textColorInt, DEFAULT_TEXT_COLOR, false))

          Text(this.displayText)
            .fontSize(13)
            .fontWeight(FontWeight.Medium)
            .fontColor(toOpaqueHexColor(this.textColorInt, DEFAULT_TEXT_COLOR, false))
            .maxLines(1)
            .textOverflow({ overflow: TextOverflow.Ellipsis })
            .layoutWeight(1)

          if (this.hasProgress) {
            Text(String(this.progress) + '%')
              .fontSize(12)
              .fontWeight(FontWeight.Bold)
              .fontColor(ACCENT_PROGRESS_COLOR)
          }
        }
        .width('100%')
        .padding({ left: 16, right: 16, top: 9, bottom: 8 })
        .alignItems(VerticalAlign.Center)

        if (this.hasProgress) {
          Progress({ value: this.progress, total: 100, type: ProgressType.Linear })
            .width('100%')
            .height(3)
            .color(ACCENT_PROGRESS_COLOR)
            .backgroundColor(TRACK_PROGRESS_COLOR)
            .style({ strokeWidth: 3, enableSmoothEffect: true })
        } else {
          Stack({ alignContent: Alignment.TopStart }) {
            Row()
              .width('35%')
              .height(3)
              .backgroundColor(ACCENT_PROGRESS_COLOR)
              .position({ x: String(this.pulseOffset) + '%', y: 0 })
          }
          .width('100%')
          .height(3)
          .backgroundColor(TRACK_PROGRESS_COLOR)
          .clip(true)
        }
      }
      .width('100%')
      .backgroundColor(toOpaqueHexColor(this.bgColorInt, DEFAULT_BG_COLOR, true))
      .position({ x: 0, y: this.topInset })
      .shadow({ radius: 8, color: '#33000000', offsetX: 0, offsetY: 2 })
      .hitTestBehavior(HitTestMode.None)
    }
  }
}
