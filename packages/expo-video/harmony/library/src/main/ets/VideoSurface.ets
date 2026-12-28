import { PiPWindow } from '@kit.ArkUI';
import { RNComponentContext } from '@rnoh/react-native-openharmony';
import { emitExpoViewEvent, ExpoError, ExpoPlayer, PlaybackObserver, resourcesByAbility, sharedObjectsByAbility } from '@expo-rnoh/expo-modules-core';

interface VideoButtons {
  showPlayPause?: boolean;
  showSeekForward?: boolean;
  showSeekBackward?: boolean;
  showBottomBar?: boolean;
}
interface VideoPosition {
  dx?: number;
  dy?: number;
}
interface FullscreenOptions {
  enable?: boolean;
}
const AUTO_HIDE_DELAY_MS: number = 3000;

function padTwo(value: number): string {
  return value < 10 ? '0' + String(value) : String(value);
}

function formatTimecode(seconds: number): string {
  const safe = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return String(hours) + ':' + padTwo(minutes) + ':' + padTwo(secs);
  }
  return padTwo(minutes) + ':' + padTwo(secs);
}

interface Props {
  player?: number;
  contentFit?: string;
  nativeControls?: boolean;
  allowsPictureInPicture?: boolean;
  startsPictureInPictureAutomatically?: boolean;
  requiresLinearPlayback?: boolean;
  buttonOptions?: VideoButtons;
  contentPosition?: VideoPosition;
  fullscreenOptions?: FullscreenOptions;
  showsTimecodes?: boolean;
}
class VideoEvent {
  public type: string;
  public data: boolean = true;
  constructor(type: string) { this.type = type; }
}

@Component
export struct VideoSurface {
  public ctx!: RNComponentContext;
  @Prop viewId: string = '';
  @Prop tag: number = 0;
  @Prop props: Record<string, Object> = {};
  @Prop @Watch('connect') revision: number = 0;
  private controller: XComponentController = new XComponentController();
  private fullController: XComponentController = new XComponentController();
  private target?: ExpoPlayer;
  private smallSurface: string = '';
  private originalWidth: number = 0;
  private originalHeight: number = 0;
  private largeSurface: string = '';
  private pip?: PiPWindow.PiPController;
  private creating?: Promise<PiPWindow.PiPController>;
  private disposed: boolean = false;
  @State private options: Props = {};
  @State private full: boolean = false;
  @State private inPip: boolean = false;
  @State private playing: boolean = false;
  @State private surfaceWidth: number = 0;
  @State private surfaceHeight: number = 0;
  @State private videoWidth: number = 0;
  @State private videoHeight: number = 0;
  @State private elapsed: number = 0;
  @State private duration: number = 0;
  @State private caption: string = '';
  @State private isMuted: boolean = false;
  @State private volume: number = 1;
  @State private isControlsVisible: boolean = true;
  @State private isScrubbing: boolean = false;
  @State private scrubTime: number = 0;
  private hideTimer: number = -1;
  private observer: PlaybackObserver = {
    onSubtitle: (text: string): void => {
      if (!this.disposed) this.caption = text;
    },
    onAudio: (muted: boolean, volume: number): void => {
      if (!this.disposed) {
        this.isMuted = muted;
        this.volume = volume;
      }
    },
    onPlayback: (state: string, width: number, height: number, time: number, duration: number): void => {
      if (this.disposed) return;
      const wasPlaying = this.playing;
      if (state === 'frame') this.emit('onFirstFrameRender');
      if (state === 'playing') this.playing = true;
      if (['idle', 'initialized', 'paused', 'completed', 'released', 'stopped', 'error'].includes(state)) {
        this.playing = false;
      }
      if (!this.isScrubbing) {
        this.elapsed = time;
      }
      this.duration = duration;
      if (!wasPlaying && this.playing) {
        if (this.isControlsVisible) {
          this.scheduleAutoHide();
        }
      } else if ((wasPlaying && !this.playing) || state === 'completed' || state === 'prepared') {
        this.clearAutoHide();
        this.isControlsVisible = true;
      }
      if (width > 0 && height > 0 && (width !== this.videoWidth || height !== this.videoHeight)) {
        this.videoWidth = width;
        this.videoHeight = height;
        this.pip?.updateContentSize(width, height);
      }
      if (this.inPip && (state === 'playing' || state === 'paused' || state === 'completed')) {
        this.pip?.updatePiPControlStatus(PiPWindow.PiPControlType.VIDEO_PLAY_PAUSE,
          this.playing ? PiPWindow.PiPControlStatus.PLAY : PiPWindow.PiPControlStatus.PAUSE);
      }
      if (state === 'released') {
        this.target = undefined;
        this.stopPip().catch((e: Error) => console.warn(e.message));
      }
    }
  };

  private emit(type: string): void {
    emitExpoViewEvent(this.ctx, this.tag, this.viewId, type, true);
  }

  aboutToAppear(): void {
    this.disposed = false;
    resourcesByAbility.get(this.ctx.uiAbilityContext)?.views.set(this.viewId,
      (args: Object[]) => this.command(args[0] as string));
    this.connect();
  }

  aboutToDisappear(): void {
    this.disposed = true;
    this.clearAutoHide();
    resourcesByAbility.get(this.ctx.uiAbilityContext)?.views.delete(this.viewId);
    this.disconnect();
    const pip = this.pip;
    if (pip) {
      pip.setAutoStartEnabled(false);
      pip.off('stateChange');
      pip.off('controlEvent');
      if (this.inPip) pip.stopPiP().catch((e: Error) => console.warn(e.message));
    }
    this.pip = undefined;
  }

  private clearAutoHide(): void {
    if (this.hideTimer !== -1) {
      clearTimeout(this.hideTimer);
      this.hideTimer = -1;
    }
  }

  private scheduleAutoHide(): void {
    this.clearAutoHide();
    if (!this.playing || this.isScrubbing || !this.isControlsVisible || this.disposed) {
      return;
    }
    this.hideTimer = setTimeout(() => {
      this.hideTimer = -1;
      if (!this.disposed && this.playing && !this.isScrubbing) {
        this.isControlsVisible = false;
      }
    }, AUTO_HIDE_DELAY_MS);
  }

  private toggleControls(): void {
    if (this.isControlsVisible) {
      this.clearAutoHide();
      this.isControlsVisible = false;
    } else {
      this.isControlsVisible = true;
      this.scheduleAutoHide();
    }
  }

  private togglePlayPause(): void {
    if (!this.target) {
      return;
    }
    this.target.command(this.playing ? 'pause' : 'play', 0);
    this.isControlsVisible = true;
    this.scheduleAutoHide();
  }

  private seekRelative(deltaSeconds: number): void {
    if (!this.target) {
      return;
    }
    const base = this.isScrubbing ? this.scrubTime : this.elapsed;
    const upper = this.duration > 0 ? this.duration : base + Math.max(0, deltaSeconds);
    const next = Math.max(0, Math.min(upper, base + deltaSeconds));
    this.elapsed = next;
    this.target.command('seek', next);
    this.isControlsVisible = true;
    this.scheduleAutoHide();
  }

  private toggleMute(): void {
    if (!this.target) {
      return;
    }
    const effectivelyMuted = this.isMuted || this.volume <= 0;
    if (effectivelyMuted) {
      if (this.volume <= 0) {
        this.target.command('volume', 1);
      }
      this.target.command('mute', 0);
    } else {
      this.target.command('mute', 1);
    }
    this.isControlsVisible = true;
    this.scheduleAutoHide();
  }

  private handleScrub(value: number, mode: SliderChangeMode): void {
    if (mode === SliderChangeMode.Begin || mode === SliderChangeMode.Moving) {
      this.isScrubbing = true;
      this.scrubTime = value;
      this.clearAutoHide();
    } else if (mode === SliderChangeMode.End || mode === SliderChangeMode.Click) {
      this.isScrubbing = false;
      this.scrubTime = value;
      this.elapsed = value;
      this.target?.command('seek', value);
      this.scheduleAutoHide();
    }
  }

  private disconnect(): void {
    this.clearAutoHide();
    this.target?.unsubscribe(this.observer);
    this.target?.detach(this.largeSurface || this.smallSurface);
    this.target = undefined;
    this.caption = '';
    this.playing = false;
    this.elapsed = 0;
    this.duration = 0;
    this.isScrubbing = false;
    this.scrubTime = 0;
    this.isMuted = false;
    this.volume = 1;
    this.videoWidth = 0;
    this.videoHeight = 0;
  }

  private connect(): void {
    this.options = (this.props as Object) as Props;
    const id = this.options.player;
    const sharedObjects = sharedObjectsByAbility.get(this.ctx.uiAbilityContext);
    const resources = resourcesByAbility.get(this.ctx.uiAbilityContext);
    if (this.target?.id !== id) {
      this.disconnect();
      this.isControlsVisible = true;
      if (id && (sharedObjects || resources)) {
        try {
          const shared = sharedObjects?.getOrNull(id);
          if (shared instanceof ExpoPlayer) {
            this.target = shared as ExpoPlayer;
          } else if (resources) {
            this.target = resources.get(id, 'player') as ExpoPlayer;
          }
          if (this.target) {
            this.target.subscribe(this.observer);
            this.target.attach(this.largeSurface || this.smallSurface);
          }
        } catch (error) {
          this.disconnect();
          console.warn((error as Error).message);
        }
      }
    }
    this.autoPip();
  }

  private autoPip(): void {
    const enabled = !!this.options.allowsPictureInPicture && !!this.options.startsPictureInPictureAutomatically
      && !!this.target && !!this.smallSurface && !this.full;
    if (this.pip) this.pip.setAutoStartEnabled(enabled);
    else if (enabled) {
      this.getPip().then(() => this.autoPip()).catch((e: Error) => console.warn(e.message));
    }
  }

  private async getPip(): Promise<PiPWindow.PiPController> {
    if (this.pip) return this.pip;
    if (!this.smallSurface || !canIUse('SystemCapability.Window.SessionManager') || !PiPWindow.isPiPEnabled()) {
      throw new ExpoError('ERR_VIDEO_PIP_UNAVAILABLE', 'Picture-in-picture is unavailable for this surface.');
    }
    if (this.creating) return this.creating;
    this.creating = this.createPip();
    try { return await this.creating; } finally { this.creating = undefined; }
  }

  private async createPip(): Promise<PiPWindow.PiPController> {
    const config: PiPWindow.PiPConfiguration = {
      context: this.ctx.uiAbilityContext,
      componentController: this.controller,
      templateType: PiPWindow.PiPTemplateType.VIDEO_PLAY,
      contentWidth: this.videoWidth || 16,
      contentHeight: this.videoHeight || 9
    };
    const pip = await PiPWindow.create(config);
    if (this.disposed) throw new ExpoError('ERR_VIDEO_DISPOSED', 'Video view was unmounted');
    pip.on('stateChange', (state: PiPWindow.PiPState) => {
      if (state === PiPWindow.PiPState.STARTED && !this.inPip) {
        this.inPip = true;
        this.emit('onPictureInPictureStart');
      } else if ((state === PiPWindow.PiPState.STOPPED || state === PiPWindow.PiPState.ERROR) && this.inPip) {
        this.inPip = false;
        this.emit('onPictureInPictureStop');
      }
    });
    pip.on('controlEvent', (event: PiPWindow.ControlEventParam) => {
      if (event.controlType === PiPWindow.PiPControlType.VIDEO_PLAY_PAUSE) {
        this.target?.command(event.status === PiPWindow.PiPControlStatus.PLAY ? 'play' : 'pause', 0);
      }
    });
    this.pip = pip;
    return pip;
  }

  private async stopPip(): Promise<void> {
    if (this.inPip) await this.pip?.stopPiP();
  }

  private async command(action: string): Promise<undefined> {
    if (action === 'exitFullscreen') {
      this.full = false;
      this.isControlsVisible = true;
      this.scheduleAutoHide();
    } else if (action === 'stopPictureInPicture') {
      await this.stopPip();
    } else if (!this.target || !this.smallSurface) {
      throw new ExpoError('ERR_VIDEO_UNATTACHED', 'VideoView requires a mounted player');
    } else if (action === 'enterFullscreen') {
      if (this.options.fullscreenOptions?.enable === false) {
        throw new ExpoError('ERR_VIDEO_FULLSCREEN_DISABLED', 'Fullscreen disabled');
      }
      await this.stopPip();
      this.full = true;
      this.isControlsVisible = true;
      this.scheduleAutoHide();
      this.autoPip();
    } else if (action === 'startPictureInPicture') {
      if (!this.options.allowsPictureInPicture || this.full) {
        throw new ExpoError('ERR_VIDEO_PIP_DISABLED', 'Enable picture-in-picture on an inline VideoView');
      }
      const pip = await this.getPip();
      if (!this.inPip) await pip.startPiP();
    } else throw new ExpoError('ERR_VIDEO_COMMAND', action);
    return undefined;
  }

  private measure(axis: string): number | string {
    if (!this.surfaceWidth || !this.surfaceHeight || !this.videoWidth || !this.videoHeight || this.options.contentFit === 'fill') {
      return '100%';
    }
    const w = this.surfaceWidth / this.videoWidth;
    const h = this.surfaceHeight / this.videoHeight;
    const scale = this.options.contentFit === 'cover' ? Math.max(w, h) : Math.min(w, h);
    return (axis === 'x' ? this.videoWidth : this.videoHeight) * scale;
  }

  @Builder
  controls(large: boolean) {
    Column()
      .width('100%')
      .height('100%')
      .backgroundColor(this.isControlsVisible ? '#22000000' : '#00000000')
      .animation({ duration: 180, curve: Curve.EaseOut })
      .accessibilityText(this.isControlsVisible ? '隐藏播放控制栏' : '显示播放控制栏')
      .onClick(() => {
        this.toggleControls();
      })

    if (this.isControlsVisible) {
      Column()
        .width('100%')
        .height(large ? 84 : 48)
        .position({ top: 0, left: 0 })
        .linearGradient({
          direction: GradientDirection.Bottom,
          colors: [['#88000000', 0.0], ['#00000000', 1.0]]
        })
        .hitTestBehavior(HitTestMode.None)

      if (large || this.options.buttonOptions?.showBottomBar !== false) {
        Column()
          .width('100%')
          .height(large ? 96 : 64)
          .position({ bottom: 0, left: 0 })
          .linearGradient({
            direction: GradientDirection.Bottom,
            colors: [['#00000000', 0.0], ['#B3000000', 1.0]]
          })
          .hitTestBehavior(HitTestMode.None)
      }

      if (large) {
        Stack({ alignContent: Alignment.Center }) {
          SymbolGlyph($r('sys.symbol.chevron_backward'))
            .fontSize(18)
            .fontWeight(FontWeight.Medium)
            .fontColor([Color.White])
        }
        .width(36)
        .height(36)
        .borderRadius(18)
        .backgroundColor('#59000000')
        .position({ top: 36, left: 12 })
        .accessibilityText('退出全屏')
        .onClick(() => {
          this.command('exitFullscreen').catch((e: Error) => console.warn(e.message));
        })
      }

      Stack({ alignContent: Alignment.Center }) {
        SymbolGlyph(
          this.isMuted || this.volume <= 0
            ? $r('sys.symbol.speaker_slash_fill')
            : $r('sys.symbol.speaker_wave_2_fill')
        )
          .fontSize(18)
          .fontWeight(FontWeight.Medium)
          .fontColor([Color.White])
      }
      .width(36)
      .height(36)
      .borderRadius(18)
      .backgroundColor('#59000000')
      .position({ top: large ? 36 : 10, right: 12 })
      .accessibilityText(this.isMuted || this.volume <= 0 ? '取消静音' : '静音')
      .onClick(() => {
        this.toggleMute();
      })

      Row({ space: large ? 32 : 20 }) {
        if (!this.options.requiresLinearPlayback && this.options.buttonOptions?.showSeekBackward !== false) {
          Stack({ alignContent: Alignment.Center }) {
            SymbolGlyph($r('sys.symbol.gobackward_10'))
              .fontSize(large ? 22 : 19)
              .fontWeight(FontWeight.Medium)
              .fontColor([Color.White])
          }
          .width(large ? 44 : 38)
          .height(large ? 44 : 38)
          .borderRadius(large ? 22 : 19)
          .backgroundColor('#59000000')
          .accessibilityText('快退 10 秒')
          .onClick(() => {
            this.seekRelative(-10);
          })
        }

        if (this.options.buttonOptions?.showPlayPause !== false) {
          Stack({ alignContent: Alignment.Center }) {
            SymbolGlyph(this.playing ? $r('sys.symbol.pause') : $r('sys.symbol.play_fill'))
              .fontSize(large ? 28 : 24)
              .fontWeight(FontWeight.Medium)
              .fontColor([Color.White])
          }
          .width(large ? 60 : 50)
          .height(large ? 60 : 50)
          .borderRadius(large ? 30 : 25)
          .backgroundColor('#73000000')
          .accessibilityText(this.playing ? '暂停' : '播放')
          .onClick(() => {
            this.togglePlayPause();
          })
        }

        if (!this.options.requiresLinearPlayback && this.options.buttonOptions?.showSeekForward !== false) {
          Stack({ alignContent: Alignment.Center }) {
            SymbolGlyph($r('sys.symbol.goforward_10'))
              .fontSize(large ? 22 : 19)
              .fontWeight(FontWeight.Medium)
              .fontColor([Color.White])
          }
          .width(large ? 44 : 38)
          .height(large ? 44 : 38)
          .borderRadius(large ? 22 : 19)
          .backgroundColor('#59000000')
          .accessibilityText('快进 10 秒')
          .onClick(() => {
            this.seekRelative(10);
          })
        }
      }

      if (large || this.options.buttonOptions?.showBottomBar !== false) {
        Row({ space: 8 }) {
          if (this.options.showsTimecodes !== false) {
            Text(formatTimecode(this.isScrubbing ? this.scrubTime : this.elapsed))
              .fontSize(12)
              .fontColor(Color.White)
              .fontWeight(FontWeight.Medium)
          }
          if (!this.options.requiresLinearPlayback) {
            Slider({
              value: this.isScrubbing ? this.scrubTime : this.elapsed,
              min: 0,
              max: this.duration > 0 ? this.duration : 1,
              step: 0.05,
              style: SliderStyle.OutSet
            })
              .layoutWeight(1)
              .height(28)
              .trackThickness(3)
              .trackColor('#4DFFFFFF')
              .selectedColor('#FFFFFFFF')
              .blockColor('#FFFFFFFF')
              .blockSize({ width: 12, height: 12 })
              .enabled(this.duration > 0)
              .onChange((v: number, mode: SliderChangeMode) => {
                this.handleScrub(v, mode);
              })
          } else {
            Progress({
              value: this.elapsed,
              total: this.duration > 0 ? this.duration : 1,
              type: ProgressType.Linear
            })
              .color('#FFFFFFFF')
              .backgroundColor('#4DFFFFFF')
              .layoutWeight(1)
          }
          if (this.options.showsTimecodes !== false) {
            Text(this.duration > 0 ? formatTimecode(this.duration) : '--:--')
              .fontSize(12)
              .fontColor('#CCFFFFFF')
              .fontWeight(FontWeight.Medium)
          }
          if (large || this.options.fullscreenOptions?.enable !== false) {
            Stack({ alignContent: Alignment.Center }) {
              SymbolGlyph(
                large
                  ? $r('sys.symbol.arrow_down_right_and_arrow_up_left')
                  : $r('sys.symbol.arrow_up_left_and_arrow_down_right')
              )
                .fontSize(17)
                .fontWeight(FontWeight.Medium)
                .fontColor([Color.White])
            }
            .width(32)
            .height(32)
            .borderRadius(16)
            .backgroundColor('#00000000')
            .accessibilityText(large ? '退出全屏' : '全屏')
            .onClick(() => {
              this.command(large ? 'exitFullscreen' : 'enterFullscreen').catch((e: Error) => console.warn(e.message));
            })
          }
        }
        .width('100%')
        .alignItems(VerticalAlign.Center)
        .padding({ left: 12, right: 12, top: 4, bottom: large ? 28 : 8 })
        .position({ bottom: 0, left: 0 })
        .onClick(() => {
          this.scheduleAutoHide();
        })
      }
    }
  }

  @Builder
  subtitles(large: boolean) {
    if (this.caption.length > 0) {
      Column() {
        Text(this.caption).fontSize(16).fontColor(Color.White).backgroundColor('#99000000')
          .textAlign(TextAlign.Center).padding(4).maxLines(3)
      }.width('94%').height('100%').justifyContent(FlexAlign.End)
        .padding({
          bottom: (large || (this.options.nativeControls !== false && this.options.buttonOptions?.showBottomBar !== false))
            && this.isControlsVisible
            ? (large ? 82 : 54)
            : 12
        })
        .hitTestBehavior(HitTestMode.None)
    }
  }

  @Builder
  fullscreen() {
    Stack({ alignContent: Alignment.Center }) {
      XComponent({ id: this.viewId + '-full', type: XComponentType.SURFACE, controller: this.fullController })
        .width(this.measure('x')).height(this.measure('y'))
        .onLoad(() => {
          this.largeSurface = this.fullController.getXComponentSurfaceId();
          this.target?.attach(this.largeSurface);
          this.emit('onFullscreenEnter');
        })
        .onDestroy(() => {
          this.largeSurface = '';
          this.surfaceWidth = this.originalWidth;
          this.surfaceHeight = this.originalHeight;
          this.target?.attach(this.smallSurface);
          this.emit('onFullscreenExit');
          this.autoPip();
        })
      this.subtitles(true)
      this.controls(true)
    }.width('100%').height('100%').backgroundColor(Color.Black).clip(true)
      .onAreaChange((_old: Area, area: Area) => {
        this.surfaceWidth = Number(area.width);
        this.surfaceHeight = Number(area.height);
      })
  }

  build() {
    Stack({ alignContent: Alignment.Center }) {
      XComponent({ id: this.viewId, type: XComponentType.SURFACE, controller: this.controller })
        .width(this.full ? '100%' : this.measure('x')).height(this.full ? '100%' : this.measure('y'))
        .translate({ x: this.options.contentPosition?.dx ?? 0, y: this.options.contentPosition?.dy ?? 0 })
        .onLoad(() => {
          this.smallSurface = this.controller.getXComponentSurfaceId();
          this.target?.attach(this.smallSurface);
          this.autoPip();
        })
        .onDestroy(() => {
          this.target?.detach(this.smallSurface);
          this.smallSurface = '';
        })
      this.subtitles(false)
      if (this.target && this.options.nativeControls !== false) {
        this.controls(false)
      }
    }
    .width('100%').height('100%').backgroundColor(Color.Black).clip(true)
    .onAreaChange((_old: Area, area: Area) => {
      this.originalWidth = Number(area.width);
      this.originalHeight = Number(area.height);
      if (!this.full) {
        this.surfaceWidth = Number(area.width);
        this.surfaceHeight = Number(area.height);
      }
    })
    .bindContentCover($$this.full, this.fullscreen(), { modalTransition: ModalTransition.NONE })
  }
}
