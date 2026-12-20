import { PiPWindow } from '@kit.ArkUI';
import { RNComponentContext } from '@rnoh/react-native-openharmony';
import { ExpoError, ExpoPlayer, PlaybackObserver, resourcesByAbility } from '@expo-rnoh/expo-modules-core';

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
  @Prop @Watch('connect') payload: string = '{}';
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
  private observer: PlaybackObserver = {
    onSubtitle: (text: string): void => {
      if (!this.disposed) this.caption = text;
    },
    onPlayback: (state: string, width: number, height: number, time: number, duration: number): void => {
      if (this.disposed) return;
      if (state === 'frame') this.emit('onFirstFrameRender');
      if (state === 'playing') this.playing = true;
      if (['idle', 'initialized', 'paused', 'completed', 'released', 'stopped', 'error'].includes(state)) {
        this.playing = false;
      }
      this.elapsed = time;
      this.duration = duration;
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
    this.ctx.rnInstance.emitDeviceEvent('expo:view:' + this.viewId, new VideoEvent(type));
  }

  aboutToAppear(): void {
    this.disposed = false;
    resourcesByAbility.get(this.ctx.uiAbilityContext)?.views.set(this.viewId,
      (args: Object[]) => this.command(args[0] as string));
    this.connect();
  }

  aboutToDisappear(): void {
    this.disposed = true;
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

  private disconnect(): void {
    this.target?.unsubscribe(this.observer);
    this.target?.detach(this.largeSurface || this.smallSurface);
    this.target = undefined;
    this.caption = '';
    this.playing = false;
    this.elapsed = 0;
    this.duration = 0;
    this.videoWidth = 0;
    this.videoHeight = 0;
  }

  private connect(): void {
    try {
      this.options = (this.payload ? JSON.parse(this.payload) : {}) as Props;
    } catch (error) {
      this.options = {};
      console.warn('Invalid VideoSurface payload: ' + (error as Error).message);
    }
    const id = this.options.player;
    const resources = resourcesByAbility.get(this.ctx.uiAbilityContext);
    if (this.target?.id !== id) {
      this.disconnect();
      if (id && resources) {
        try {
          this.target = resources.get(id, 'player') as ExpoPlayer;
          this.target.subscribe(this.observer);
          this.target.attach(this.largeSurface || this.smallSurface);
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
    if (large || this.options.buttonOptions?.showBottomBar !== false) {
      Row({ space: 8 }) {
        if (this.options.buttonOptions?.showPlayPause !== false) {
          Button(this.playing ? '暂停' : '播放')
            .onClick(() => { this.target?.command(this.playing ? 'pause' : 'play', 0); })
        }
        if (!this.options.requiresLinearPlayback && this.duration > 0) {
          Slider({ value: this.elapsed, min: 0, max: this.duration, step: 0.1 })
            .layoutWeight(1)
            .onChange((v: number, mode: SliderChangeMode) => {
              if (mode === SliderChangeMode.End || mode === SliderChangeMode.Click) this.target?.command('seek', v);
            })
        }
        if (large || this.options.fullscreenOptions?.enable !== false) {
          Button(large ? '退出全屏' : '全屏')
            .onClick(() => {
              this.command(large ? 'exitFullscreen' : 'enterFullscreen').catch((e: Error) => console.warn(e.message));
            })
        }
      }.width('100%').padding(8).backgroundColor('#65000000').position({ bottom: 0 })
    }
  }

  @Builder
  subtitles() {
    if (this.caption.length > 0) {
      Column() {
        Text(this.caption).fontSize(16).fontColor(Color.White).backgroundColor('#99000000')
          .textAlign(TextAlign.Center).padding(4).maxLines(3)
      }.width('94%').height('100%').justifyContent(FlexAlign.End)
        .padding({ bottom: this.options.nativeControls === false ? 8 : 52 })
        .hitTestBehavior(HitTestMode.None)
    }
  }

  @Builder
  fullscreen() {
    Stack() {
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
      this.subtitles()
      this.controls(true)
    }.width('100%').height('100%').backgroundColor(Color.Black).clip(true)
      .onAreaChange((_old: Area, area: Area) => {
        this.surfaceWidth = Number(area.width);
        this.surfaceHeight = Number(area.height);
      })
  }

  build() {
    Stack() {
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
      this.subtitles()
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
