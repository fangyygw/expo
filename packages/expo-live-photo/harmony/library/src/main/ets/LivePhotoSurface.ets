import { RNComponentContext } from '@rnoh/react-native-openharmony';
import { emitExpoViewEvent } from '@expo-rnoh/expo-modules-core';
import { fileIo as fs, fileUri } from '@kit.CoreFileKit';

interface Source {
  photoUri?: string;
  pairedVideoUri?: string;
}

interface LiveProps {
  source?: Source | null;
  isMuted?: boolean;
  contentFit?: string;
  useDefaultGestureRecognizer?: boolean;
  action?: string;
  command?: number;
}

interface ResolvedUri {
  uri: string;
  error: string;
}

class LiveEvent {
  public type: string;
  public data: Record<string, string> = {};

  constructor(name: string, message?: string) {
    this.type = name;
    if (message !== undefined && message.length > 0) {
      this.data['message'] = message;
    }
  }
}

const HINT_PLAYBACK_DURATION_MS: number = 800;

function isReadableRegularFile(sandboxPath: string): boolean {
  if (sandboxPath.length === 0) {
    return false;
  }
  try {
    if (!fs.accessSync(sandboxPath)) {
      return false;
    }
    const stat = fs.statSync(sandboxPath);
    return stat.isFile();
  } catch {
    return false;
  }
}

function resolveLocalFileUri(rawInput: Object | undefined, label: string): ResolvedUri {
  if (typeof rawInput !== 'string' || rawInput.trim().length === 0) {
    const missingResult: ResolvedUri = {
      uri: '',
      error: 'the `photoUri` and `pairedVideoUri` have to be provided',
    };
    return missingResult;
  }

  const raw = rawInput.trim();
  let verifiedPath: string = '';

  if (raw.startsWith('file://')) {
    if (raw.indexOf('?') >= 0 || raw.indexOf('#') >= 0) {
      const queryResult: ResolvedUri = {
        uri: '',
        error: 'Invalid ' + label + ': local file URI must not contain query parameters or fragments',
      };
      return queryResult;
    }

    try {
      const parsed = new fileUri.FileUri(raw);
      if (isReadableRegularFile(parsed.path)) {
        verifiedPath = parsed.path;
      }
    } catch {
      // Fallback below for file:/// URIs with encoded characters
    }

    if (verifiedPath.length === 0 && raw.startsWith('file:///')) {
      try {
        const decoded = decodeURIComponent(raw.substring('file://'.length));
        if (isReadableRegularFile(decoded)) {
          verifiedPath = decoded;
        }
      } catch {
        const decodeResult: ResolvedUri = {
          uri: '',
          error: 'Invalid ' + label + ': malformed URI encoding',
        };
        return decodeResult;
      }
    }

    if (verifiedPath.length === 0) {
      const notFoundResult: ResolvedUri = {
        uri: '',
        error: 'File does not exist for ' + label + ': ' + raw,
      };
      return notFoundResult;
    }
  } else if (raw.startsWith('/')) {
    if (!isReadableRegularFile(raw)) {
      const missingPathResult: ResolvedUri = {
        uri: '',
        error: 'File does not exist for ' + label + ': ' + raw,
      };
      return missingPathResult;
    }
    verifiedPath = raw;
  } else {
    const schemeResult: ResolvedUri = {
      uri: '',
      error: 'Invalid ' + label + ': only local file URIs or absolute file paths are supported',
    };
    return schemeResult;
  }

  try {
    const normalized = fileUri.getUriFromPath(verifiedPath);
    const okResult: ResolvedUri = {
      uri: normalized,
      error: '',
    };
    return okResult;
  } catch (error) {
    const err = error as Error;
    const uriErrResult: ResolvedUri = {
      uri: '',
      error: 'Failed to resolve URI for ' + label + ': ' + err.message,
    };
    return uriErrResult;
  }
}

@Component
export struct LivePhotoSurface {
  public ctx!: RNComponentContext;
  @Prop viewId: string = '';
  @Prop tag: number = 0;
  @Prop props: Record<string, Object> = {};
  @Prop @Watch('update') revision: number = 0;
  @State private photo: string = '';
  @State private movie: string = '';
  @State private muted: boolean = true;
  @State private playing: boolean = false;
  @State private fit: ImageFit = ImageFit.Contain;
  private controller: VideoController = new VideoController();
  private command: number = 0;
  private sourceKey: string = '';
  private gestureEnabled: boolean = true;
  private previewReady: boolean = false;
  private movieReady: boolean = false;
  private loadCompleted: boolean = false;
  private hasLoadError: boolean = false;
  private disposed: boolean = false;
  private loadGeneration: number = 0;
  private boundGeneration: number = 0;
  private pendingHint: boolean = false;
  private timer: number = -1;

  aboutToAppear(): void {
    this.disposed = false;
    this.update();
  }

  aboutToDisappear(): void {
    this.disposed = true;
    this.pendingHint = false;
    this.clearHintTimer();
    if (this.playing) {
      this.playing = false;
      try {
        this.controller.pause();
      } catch {
        // Ignore teardown controller errors
      }
    }
  }

  private clearHintTimer(): void {
    if (this.timer !== -1) {
      clearTimeout(this.timer);
      this.timer = -1;
    }
  }

  private emit(type: string, message?: string): void {
    if (this.disposed) {
      return;
    }
    const event = new LiveEvent(type, message);
    emitExpoViewEvent(this.ctx, this.tag, this.viewId, event.type, event.data);
  }

  private reportLoadError(message: string): void {
    if (this.hasLoadError || this.disposed) {
      return;
    }
    this.hasLoadError = true;
    this.previewReady = false;
    this.movieReady = false;
    this.loadCompleted = false;
    this.emit('onLoadError', message);
  }

  private maybeCompleteLoad(): void {
    if (this.disposed || this.hasLoadError || this.loadCompleted) {
      return;
    }
    if (this.previewReady && this.movieReady) {
      this.loadCompleted = true;
      this.emit('onLoadComplete');
    }
  }

  private stop(): void {
    this.pendingHint = false;
    this.clearHintTimer();
    if (!this.playing) {
      return;
    }
    this.playing = false;
    try {
      this.controller.pause();
      this.controller.setCurrentTime(0);
    } catch {
      // Ignore controller errors when view is detached or idle
    }
    this.emit('onPlaybackStop');
  }

  private update(): void {
    if (this.disposed) {
      return;
    }

    const options: LiveProps = (this.props as Object) as LiveProps;

    const hasSource = options.source !== undefined && options.source !== null;
    const rawPhoto = hasSource ? (options.source?.photoUri ?? '') : '';
    const rawVideo = hasSource ? (options.source?.pairedVideoUri ?? '') : '';
    const nextSourceKey = hasSource ? rawPhoto + '\n' + rawVideo : '';
    const sourceChanged = nextSourceKey !== this.sourceKey;

    if (sourceChanged) {
      this.sourceKey = nextSourceKey;
      this.loadGeneration += 1;
      this.stop();
      this.hasLoadError = false;
      this.loadCompleted = false;

      if (!hasSource) {
        this.photo = '';
        this.movie = '';
        this.previewReady = false;
        this.movieReady = false;
      } else {
        this.emit('onLoadStart');
        const resolvedPhoto = resolveLocalFileUri(rawPhoto, 'photoUri');
        if (resolvedPhoto.error.length > 0) {
          this.photo = '';
          this.movie = '';
          this.reportLoadError(resolvedPhoto.error);
        } else {
          const resolvedVideo = resolveLocalFileUri(rawVideo, 'pairedVideoUri');
          if (resolvedVideo.error.length > 0) {
            this.photo = '';
            this.movie = '';
            this.reportLoadError(resolvedVideo.error);
          } else {
            const photoChanged = resolvedPhoto.uri !== this.photo;
            const movieChanged = resolvedVideo.uri !== this.movie;
            this.boundGeneration = this.loadGeneration;
            if (photoChanged) {
              this.previewReady = false;
              this.photo = resolvedPhoto.uri;
            }
            if (movieChanged) {
              this.movieReady = false;
              this.movie = resolvedVideo.uri;
            }
            if (!photoChanged && this.previewReady) {
              this.emit('onPreviewPhotoLoad');
              this.maybeCompleteLoad();
            }
          }
        }
      }
    }

    const nextFit = options.contentFit === 'cover' ? ImageFit.Cover : ImageFit.Contain;
    const fitChanged = nextFit !== this.fit;
    if (fitChanged) {
      this.fit = nextFit;
      if (!sourceChanged && this.photo.length > 0 && this.movie.length > 0 && !this.hasLoadError) {
        this.stop();
        if (this.previewReady && this.movieReady) {
          this.emit('onLoadStart');
          this.emit('onPreviewPhotoLoad');
          this.emit('onLoadComplete');
        }
      }
    }

    const nextMuted = options.isMuted !== undefined ? options.isMuted : true;
    if (nextMuted !== this.muted) {
      this.muted = nextMuted;
    }

    const nextGesture = options.useDefaultGestureRecognizer !== undefined
      ? options.useDefaultGestureRecognizer
      : true;
    if (nextGesture !== this.gestureEnabled) {
      this.gestureEnabled = nextGesture;
    }

    if (options.command !== undefined && options.command > 0 && this.command !== options.command) {
      this.command = options.command;
      if (options.action === 'stop') {
        this.stop();
      } else if (
        (options.action === 'full' || options.action === 'hint') &&
        this.movieReady &&
        this.movie.length > 0 &&
        !this.hasLoadError
      ) {
        if (this.playing) {
          this.stop();
        }
        this.clearHintTimer();
        this.pendingHint = options.action === 'hint';
        try {
          this.controller.setCurrentTime(0);
          this.controller.start();
        } catch (error) {
          this.pendingHint = false;
          const err = error as Error;
          console.warn('[ExpoLivePhoto] Failed to start playback: ' + err.message);
        }
      }
    }
  }

  build() {
    Stack() {
      if (this.movie.length > 0) {
        Video({ src: this.movie, controller: this.controller })
          .width('100%')
          .height('100%')
          .objectFit(this.fit)
          .controls(false)
          .muted(this.muted)
          .hitTestBehavior(HitTestMode.None)
          .onPrepared(() => {
            if (
              this.disposed ||
              this.hasLoadError ||
              this.sourceKey.length === 0 ||
              this.boundGeneration !== this.loadGeneration
            ) {
              return;
            }
            this.movieReady = true;
            this.maybeCompleteLoad();
          })
          .onStart(() => {
            if (
              this.disposed ||
              this.sourceKey.length === 0 ||
              this.boundGeneration !== this.loadGeneration
            ) {
              return;
            }
            if (!this.playing) {
              this.playing = true;
              this.emit('onPlaybackStart');
            }
            if (this.pendingHint) {
              this.pendingHint = false;
              this.clearHintTimer();
              this.timer = setTimeout(() => {
                this.timer = -1;
                this.stop();
              }, HINT_PLAYBACK_DURATION_MS);
            }
          })
          .onFinish(() => {
            if (
              this.disposed ||
              this.sourceKey.length === 0 ||
              this.boundGeneration !== this.loadGeneration
            ) {
              return;
            }
            this.stop();
          })
          .onError(() => {
            if (
              this.disposed ||
              this.sourceKey.length === 0 ||
              this.boundGeneration !== this.loadGeneration
            ) {
              return;
            }
            this.reportLoadError('Video loading failed');
          })
      }
      if (this.photo.length > 0) {
        Image(this.photo)
          .width('100%')
          .height('100%')
          .objectFit(this.fit)
          .opacity(this.playing ? 0 : 1)
          .hitTestBehavior(HitTestMode.None)
          .onComplete(() => {
            if (
              this.disposed ||
              this.hasLoadError ||
              this.sourceKey.length === 0 ||
              this.boundGeneration !== this.loadGeneration
            ) {
              return;
            }
            if (!this.previewReady) {
              this.previewReady = true;
              this.emit('onPreviewPhotoLoad');
              this.maybeCompleteLoad();
            }
          })
          .onError(() => {
            if (
              this.disposed ||
              this.sourceKey.length === 0 ||
              this.boundGeneration !== this.loadGeneration
            ) {
              return;
            }
            this.reportLoadError('Preview loading failed');
          })
      }
    }
    .width('100%')
    .height('100%')
    .hitTestBehavior(HitTestMode.None)
  }
}
