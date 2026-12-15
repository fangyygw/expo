import { RNComponentContext } from '@rnoh/react-native-openharmony';

interface Source {
  photoUri: string;
  pairedVideoUri: string;
}
interface LiveProps {
  source?: Source;
  isMuted?: boolean;
  contentFit?: string;
  action?: string;
  command?: number;
}
class LiveEvent {
  public type: string;
  public data: Record<string, string> = {};
  constructor(name: string, message?: string) {
    this.type = name;
    if (message) this.data['message'] = message;
  }
}

@Component
export struct LivePhotoSurface {
  public ctx!: RNComponentContext;
  @Prop viewId: string = '';
  @Prop @Watch('update') payload: string = '{}';
  @State private photo: string = '';
  @State private movie: string = '';
  @State private muted: boolean = true;
  @State private playing: boolean = false;
  @State private fit: ImageFit = ImageFit.Cover;
  private controller: VideoController = new VideoController();
  private command: number = 0;
  private previewReady: boolean = false;
  private movieReady: boolean = false;
  private timer: number = -1;

  aboutToAppear(): void { this.update(); }
  aboutToDisappear(): void { clearTimeout(this.timer); }
  private emit(type: string, message?: string): void {
    this.ctx.rnInstance.emitDeviceEvent('expo:view:' + this.viewId, new LiveEvent(type, message));
  }
  private stop(): void {
    clearTimeout(this.timer);
    if (!this.playing) return;
    this.controller.pause();
    this.playing = false;
    this.emit('onPlaybackStop');
  }
  private update(): void {
    const options = JSON.parse(this.payload) as LiveProps;
    const still = options.source?.photoUri ?? '';
    const movie = options.source?.pairedVideoUri ?? '';
    if (still !== this.photo || movie !== this.movie) {
      this.stop();
      this.previewReady = false;
      this.movieReady = false;
      this.photo = still;
      this.movie = movie;
      if (still) this.emit('onLoadStart');
    }
    this.fit = options.contentFit === 'contain' ? ImageFit.Contain : ImageFit.Cover;
    this.muted = options.isMuted ?? true;
    if (options.command && this.command !== options.command) {
      this.command = options.command;
      if (options.action === 'stop') {
        this.stop();
      } else if (this.movieReady) {
        clearTimeout(this.timer);
        this.controller.setCurrentTime(0);
        this.controller.start();
        if (options.action === 'hint') this.timer = setTimeout(() => this.stop(), 800);
      }
    }
  }

  build() {
    Stack() {
      if (this.movie) {
        Video({src: this.movie, controller: this.controller})
          .width('100%').height('100%').objectFit(this.fit).controls(false).muted(this.muted)
          .onPrepared(() => {
            this.movieReady = true;
            if (this.previewReady) this.emit('onLoadComplete');
          })
          .onStart(() => {
            this.playing = true;
            this.emit('onPlaybackStart');
          })
          .onFinish(() => this.stop())
          .onError(() => this.emit('onLoadError', 'Video loading failed'))
      }
      if (this.photo) {
        Image(this.photo)
          .width('100%').height('100%').objectFit(this.fit).opacity(this.playing ? 0 : 1)
          .onComplete(() => {
            if (!this.previewReady) {
              this.previewReady = true;
              this.emit('onPreviewPhotoLoad');
              if (this.movieReady) this.emit('onLoadComplete');
            }
          })
          .onError(() => this.emit('onLoadError', 'Preview loading failed'))
      }
    }.width('100%').height('100%')
  }
}
