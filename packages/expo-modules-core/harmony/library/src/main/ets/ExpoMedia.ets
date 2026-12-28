import { media } from '@kit.MediaKit';
import { PlaybackSession, PlaybackInfo, Controls } from './PlaybackSession';
import { fileIo as fs, fileUri } from '@kit.CoreFileKit';
import { ExpoModuleContext, ExpoModule, ExpoError, rawAssetPath } from './ExpoModule';
import { AsyncFunction, Class, Constructor, Function, isInsideModuleDefinition, Property } from './ModuleDefinition';
import { SharedObject } from './SharedObject';

export class MediaSource {
  public uri?: string;
  public headers?: Record<string, string>;
  public useCaching?: boolean;
  public contentType?: string;
  public drm?: Object;
}

export interface MediaCache {
  register(id: number): void;
  unregister(id: number): void;
  resolve(id: number, source: MediaSource): string | undefined;
  detach(id: number): void;
}

class MediaTrack {
  public id: string;
  public language: string;
  public label: string;
  public name?: string;
  public selected: boolean;
  constructor(index: number, description: media.MediaDescription, selected: boolean) {
    this.id = String(index);
    this.language = String(description['language'] ?? 'und');
    this.name = description['track_name'] as string | undefined;
    this.label = this.name || this.language;
    this.selected = selected;
  }
}

export interface PlaybackObserver {
  onSubtitle?: (text: string) => void;
  onAudio?: (muted: boolean, volume: number) => void;
  onPlayback: (state: string, width: number, height: number, time: number, duration: number) => void;
}

class PlayerEvent {
  public state: string;
  public duration: number;
  public position: number;
  public width: number;
  public height: number;
  public error?: string;
  public buffered: number = -1;
  public buffering: boolean = false;
  public live: boolean = false;
  public audioTracks?: MediaTrack[];
  public subtitleTracks?: MediaTrack[];
  public samples?: number[];
  public muted?: boolean;
  public rate?: number;

  constructor(state: string, player?: media.AVPlayer, error?: string) {
    this.state = state;
    this.duration = player ? Math.max(0, player.duration) / 1000 : 0;
    this.position = player ? Math.max(0, player.currentTime) / 1000 : 0;
    this.width = player ? player.width : 0;
    this.height = player ? player.height : 0;
    this.error = error;
  }
}

export class ExpoPlayer extends SharedObject {
  public id: number = 0;
  private context: ExpoModuleContext;
  private video: boolean;
  private surface: string = '';
  private uri: string = '';
  private player?: media.AVPlayer;
  private file?: fs.File;
  private raw: string = '';
  private playing: boolean = false;
  private muted: boolean = false;
  private gain: number = 1;
  private loop: boolean = false;
  private speed: number = 1;
  private startTime: number = 0;
  private version: number = 0;
  private ready: boolean = false;
  private preparing: boolean = false;
  private cache?: MediaCache;
  private observers: Set<PlaybackObserver> = new Set();
  private buffered: number = -1;
  private buffering: boolean = false;
  private disposed: boolean = false;
  private sampling: boolean = false;
  private tracksRevision: number = 0;
  private audioTracks: MediaTrack[] = [];
  private subtitleTracks: MediaTrack[] = [];
  private cue?: media.SubtitleInfo;
  private caption: string = '';
  public session: PlaybackSession;

  constructor(context: ExpoModuleContext, video: boolean, cache?: MediaCache) {
    super();
    this.appContext = context;
    this.__expo_module_name__ = video ? 'ExpoVideo' : 'ExpoAudio';
    this.__expo_class_name__ = 'NativePlayer';
    this.cache = cache;
    this.context = context;
    this.video = video;
    this.session = new PlaybackSession(context, video, (action: string, value: number) => {
      this.command(action, value);
    });
  }

  public override sharedObjectDidRegister(): void {
    this.id = this.sharedObjectId;
    this.cache?.register(this.id);
  }

  public override deallocate(): void {
    this.release();
  }

  public getPlaybackRate(): number {
    return this.speed;
  }

  public getVolume(): number {
    return this.gain;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isLooping(): boolean {
    return this.loop;
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  public getCurrentTime(): number {
    return this.player ? Math.max(0, this.player.currentTime) / 1000 : this.startTime / 1000;
  }

  public getDuration(): number {
    return this.player ? Math.max(0, this.player.duration) / 1000 : 0;
  }

  public getStatus(): string {
    if (this.ready) return 'readyToPlay';
    if (this.preparing) return 'loading';
    return 'idle';
  }

  private emitPlayerEvent(event: PlayerEvent): void {
    if (this.sharedObjectId > 0) {
      this.emit('__playerUpdate', event);
    } else {
      this.context.emit('expo:player:' + this.id, event);
    }
  }

  public subscribe(observer: PlaybackObserver): void {
    if (this.disposed) throw new ExpoError('ERR_PLAYER_DISPOSED', 'Released player');
    this.observers.add(observer);
    observer.onAudio?.(this.muted, this.gain);
    const current = this.player;
    if (current) observer.onPlayback(current.state, current.width, current.height,
      Math.max(0, current.currentTime) / 1000, Math.max(0, current.duration) / 1000);
  }

  public unsubscribe(observer: PlaybackObserver): void {
    this.observers.delete(observer);
  }

  public detach(surface: string): void {
    if (surface === this.surface) this.surface = '';
  }

  public attach(surface: string): void {
    if (this.surface === surface) return;
    this.surface = surface;
    if (this.player?.state === 'initialized' && surface) {
      this.prepare(this.player);
    } else if (this.player && this.ready && surface) {
      this.player.surfaceId = surface;
    }
  }

  private notify(state: string, error?: string): void {
    if (this.player) {
      const event = new PlayerEvent(state, this.player, error);
      this.session.update(this.player.state === 'playing',event.position,event.duration);
      event.buffered = this.buffered;
      event.buffering = this.buffering;
      event.live = this.ready && this.player.duration < 0;
      if (state === 'prepared' || state === 'tracks') {
        event.audioTracks = this.audioTracks;
        event.subtitleTracks = this.subtitleTracks;
      }
      if (state === 'seek' || state === 'completed' || state === 'error') this.cue = undefined;
      const cue = this.cue;
      const start = cue?.startTime ?? 0;
      const now = this.player.currentTime;
      const text = cue && now >= start && now < start + (cue.duration ?? 0) ? (cue.text ?? '') : '';
      if (text !== this.caption) {
        this.caption = text;
        this.observers.forEach((observer: PlaybackObserver) => observer.onSubtitle?.(text));
      }
      this.emitPlayerEvent(event);
      this.observers.forEach((observer: PlaybackObserver) => {
        observer.onPlayback(state, event.width, event.height, event.position, event.duration);
      });
    }
  }

  private failed(error: Error): void {
    this.notify('error', error.message);
  }

  private prepare(player: media.AVPlayer): void {
    if ((this.video && !this.surface) || this.preparing) return;
    this.preparing = true;
    if (this.video) player.surfaceId = this.surface;
    player.prepare().catch((err: Error) => {
      if (player === this.player) {
        this.preparing = false;
        this.failed(err);
      }
    });
  }

  private async readTracks(player: media.AVPlayer): Promise<void> {
    const revision = ++this.tracksRevision;
    const info = await player.getTrackDescription();
    const selected = await player.getSelectedTracks();
    if (this.player !== player || revision !== this.tracksRevision) return;
    const audio: MediaTrack[] = [];
    const subtitles: MediaTrack[] = [];
    for (const desc of info) {
      const index = Number(desc['track_index']);
      if (!Number.isInteger(index) || index < 0) continue;
      const kind = Number(desc['track_type']);
      const track = new MediaTrack(index, desc, selected.includes(index));
      if (kind === media.MediaType.MEDIA_TYPE_AUD) audio.push(track);
      if (kind === media.MediaType.MEDIA_TYPE_SUBTITLE) subtitles.push(track);
    }
    this.audioTracks = audio;
    this.subtitleTracks = subtitles;
    if (this.ready) this.notify('tracks');
  }

  private async prepared(player: media.AVPlayer): Promise<void> {
    if (this.video) {
      try {
        await this.readTracks(player);
      } catch (error) {
        // Some live streams expose track descriptions only after the first frame.
        console.warn('Video track metadata: ' + (error as Error).message);
      }
    }
    if (this.player !== player || this.disposed) return;
    this.preparing = false;
    this.ready = true;
    this.configure(player);
    this.notify('prepared');
    if (this.startTime > 0) player.seek(this.startTime, media.SeekMode.SEEK_CLOSEST);
    if (this.playing) player.play().catch((err: Error) => {
      if (player === this.player) this.failed(err);
    });
  }

  private selectTrack(subtitle: boolean, index: number): void {
    const player = this.player;
    if (!player || !this.ready) throw new ExpoError('ERR_VIDEO_TRACK', 'No prepared player');
    const tracks = subtitle ? this.subtitleTracks : this.audioTracks;
    const current = tracks.find((item: MediaTrack) => item.selected);
    if (index === -1 && !current) return;
    if (index !== -1 && !tracks.some((item: MediaTrack) => item.id === String(index))) {
      throw new ExpoError('ERR_VIDEO_TRACK', 'Track does not belong to this source');
    }
    if (current?.id === String(index)) return;
    if (subtitle) this.cue = undefined;
    const change = index === -1 ? player.deselectTrack(Number(current!.id)) : player.selectTrack(index);
    change.then(async () => {
      if (this.player === player) await this.readTracks(player);
    }).catch((error: Error) => {
      if (this.player === player) this.notify('trackError', error.message);
    });
  }

  private configure(player: media.AVPlayer): void {
    player.loop = this.loop;
    player.setVolume(this.muted ? 0 : this.gain);
    if (this.speed !== 1 && player.duration >= 0) player.setPlaybackRate(this.speed);
  }

  public async load(source: MediaSource): Promise<null> {
    const generation = ++this.version;
    this.cache?.detach(this.id);
    this.startTime = 0;
    if (!source?.uri) this.playing = false;
    await this.cleanup();
    if (this.disposed || generation !== this.version) return null;
    this.uri = source?.uri ?? '';
    if (!this.uri) {
      this.observers.forEach((observer: PlaybackObserver) => observer.onPlayback('idle', 0, 0, 0, 0));
      return null;
    }
    if (source.drm) throw new ExpoError('ERR_VIDEO_DRM', 'A DRM session is required for this source');
    const supportedUriPattern = new RegExp('^(?:https?:|asset:|rawfile:|resource:|file:|datashare:|/)', 'i');
    if (!supportedUriPattern.test(this.uri)) {
      throw new ExpoError('ERR_MEDIA_SOURCE', 'Unsupported media URI');
    }
    const player = await media.createAVPlayer();
    if (this.disposed || generation !== this.version) {
      await player.release();
      return null;
    }
    this.player = player;
    player.on('error', (error) => {
      if (player === this.player) this.failed(error);
    });
    player.on('stateChange', (state: media.AVPlayerState) => {
      if (player !== this.player) return;
      if (state === 'initialized') this.prepare(player);
      if (state === 'prepared') {
        this.prepared(player).catch((error: Error) => {
          if (this.player === player) this.failed(error);
        });
        return;
      }
      if (state === 'completed' && !this.loop) this.playing = false;
      this.notify(state);
    });
    if (this.video) {
      const refresh = (): void => {
        if (player !== this.player || !this.ready) return;
        this.readTracks(player).catch((error: Error) => console.warn(error.message));
      };
      player.on('trackChange', refresh);
      player.on('trackInfoUpdate', refresh);
      player.on('subtitleUpdate', (cue: media.SubtitleInfo) => {
        if (player !== this.player) return;
        this.cue = cue;
        this.notify('subtitle');
      });
    }
    player.on('seekDone', () => {
      if (player === this.player) this.notify('seek');
    });
    player.on('videoSizeChange', () => {
      if (player === this.player) this.notify('size');
    });
    player.on('bufferingUpdate', (kind: media.BufferingInfoType, amount: number) => {
      if (player !== this.player) return;
      if (kind === media.BufferingInfoType.CACHED_DURATION) {
        this.buffered = (Math.max(player.currentTime, 0) + amount) / 1000;
      } else if (kind === media.BufferingInfoType.BUFFERING_START) this.buffering = true;
      else if (kind === media.BufferingInfoType.BUFFERING_END) this.buffering = false;
      this.notify('buffer');
    });
    player.on('timeUpdate', () => {
      if (player === this.player) this.notify('time');
    });
    if (!this.video) {
      player.on('amplitudeUpdate', (values: number[]) => {
        if (player !== this.player || !this.sampling || values.length === 0) return;
        const event = new PlayerEvent('sample', player);
        const normalized: number[] = [];
        for (let i = 0; i < values.length; i++) {
          const raw = values[i];
          const scaled = Math.abs(raw) > 1.0 ? raw / 32768.0 : raw;
          normalized.push(Math.max(-1.0, Math.min(1.0, scaled)));
        }
        event.samples = normalized;
        this.emitPlayerEvent(event);
      });
    }
    player.on('startRenderFrame', () => {
      if (player === this.player) this.notify('frame');
    });
    const cached = this.cache?.resolve(this.id, source);
    if (cached) this.uri = cached;
    if (new RegExp('^https?://', 'i').test(this.uri)) {
      if (source.headers) {
        const remote = media.createMediaSourceWithUrl(this.uri, source.headers);
        await player.setMediaSource(remote);
      } else {
        player.url = this.uri;
      }
    } else if (new RegExp('^(asset:|rawfile:|resource:)', 'i').test(this.uri)) {
      this.raw = rawAssetPath(this.uri);
      const fd = this.context.ability.resourceManager.getRawFdSync(this.raw);
      player.fdSrc = {fd: fd.fd, offset: fd.offset, length: fd.length};
    } else {
      let target = this.uri;
      if (!new RegExp('^datashare:', 'i').test(target)) {
        const cleanUri = target.split(new RegExp('[?#]'))[0];
        if (new RegExp('^file://', 'i').test(cleanUri)) {
          try {
            target = new fileUri.FileUri(cleanUri).path;
          } catch (error) {
            throw new ExpoError('ERR_MEDIA_SOURCE', 'Invalid media file URI: ' + (error as Error).message);
          }
        } else {
          target = cleanUri;
        }
      }
      let opened: fs.File;
      try {
        opened = fs.openSync(target, fs.OpenMode.READ_ONLY);
      } catch (error) {
        throw new ExpoError('ERR_MEDIA_SOURCE', 'Failed to open media source: ' + (error as Error).message);
      }
      this.file = opened;
      let stat: fs.Stat;
      try {
        stat = fs.statSync(opened.fd);
      } catch (error) {
        this.file = undefined;
        try {
          fs.closeSync(opened);
        } catch (closeError) {
          console.warn((closeError as Error).message);
        }
        throw new ExpoError('ERR_MEDIA_SOURCE', 'Failed to inspect media source: ' + (error as Error).message);
      }
      if (!stat.isFile() || stat.size <= 0) {
        this.file = undefined;
        try {
          fs.closeSync(opened);
        } catch (closeError) {
          console.warn((closeError as Error).message);
        }
        throw new ExpoError('ERR_MEDIA_SOURCE', 'Media source must be a non-empty file');
      }
      player.fdSrc = { fd: opened.fd, offset: 0, length: stat.size };
    }
    return null;
  }

  public command(action: string, value: number): null {
    const player = this.player;
    switch (action) {
      case 'audioTrack':
      case 'subtitleTrack':
        this.selectTrack(action === 'subtitleTrack', value);
        break;
      case 'play':
        this.playing = true;
        if (player && this.ready && player.state !== 'playing') {
          player.play().catch((err: Error) => { if (player === this.player) this.failed(err); });
        }
        break;
      case 'pause':
        this.playing = false;
        if (player?.state === 'playing') player.pause().catch((err: Error) => this.failed(err));
        break;
      case 'seek':
        this.startTime = Math.max(0, Math.round(value * 1000));
        if (player && this.ready) player.seek(this.startTime, media.SeekMode.SEEK_CLOSEST);
        break;
      case 'mute': {
        const nextMuted = !!value;
        const changed = this.muted !== nextMuted;
        this.muted = nextMuted;
        this.observers.forEach((observer: PlaybackObserver) => observer.onAudio?.(this.muted, this.gain));
        if (changed) {
          const event = new PlayerEvent('mute', player);
          event.muted = this.muted;
          this.emitPlayerEvent(event);
        }
        break;
      }
      case 'volume': {
        this.gain = Math.max(0, Math.min(1, value));
        this.observers.forEach((observer: PlaybackObserver) => observer.onAudio?.(this.muted, this.gain));
        break;
      }
      case 'loop': this.loop = !!value; break;
      case 'sample': this.sampling = !!value; break;
      case 'rate':
        if (!Number.isFinite(value) || value < 0.125 || value > 4) {
          throw new ExpoError('ERR_PLAYBACK_RATE', 'Expected a rate between 0.125 and 4');
        }
        if (player && this.ready) player.setPlaybackRate(value);
        this.speed = value;
        if (this.sharedObjectId > 0) {
          const rateEvent = new PlayerEvent('rate', player);
          rateEvent.rate = this.speed;
          this.emit('__playerUpdate', rateEvent);
        }
        break;
      default: throw new ExpoError('ERR_MEDIA_COMMAND', action);
    }
    if (player && this.ready) {
      if (action === 'loop') player.loop = this.loop;
      if (action === 'mute' || action === 'volume') player.setVolume(this.muted ? 0 : this.gain);
    }
    return null;
  }

  public release(): void {
    this.disposed = true;
    this.sampling = false;
    this.session.close();
    this.cache?.unregister(this.id);
    this.observers.forEach((observer: PlaybackObserver) => observer.onPlayback('released', 0, 0, 0, 0));
    this.observers.clear();
    this.cleanup().catch((err: Error) => console.warn(err.message));
  }

  private async cleanup(): Promise<void> {
    this.session.update(false, 0, 0);
    const player = this.player;
    const file = this.file;
    const raw = this.raw;
    this.audioTracks = [];
    this.subtitleTracks = [];
    this.cue = undefined;
    this.caption = '';
    this.observers.forEach((observer: PlaybackObserver) => observer.onSubtitle?.(''));
    this.player = undefined;
    this.file = undefined;
    this.raw = '';
    this.ready = false;
    this.preparing = false;
    this.buffered = -1;
    this.buffering = false;
    if (player && !this.video) {
      try {
        player.off('amplitudeUpdate');
      } catch (err) {
        console.warn((err as Error).message);
      }
    }
    try {
      await player?.release();
    } finally {
      if (file) fs.closeSync(file);
      if (raw) this.context.ability.resourceManager.closeRawFdSync(raw);
    }
  }
}

export function bindPlayer(module: ExpoModule, context: ExpoModuleContext, video: boolean, cache?: MediaCache): void {
  const setPlaybackSession = async (args: Object[]): Promise<null> => {
    const player = context.resources.get(args[0] as number, 'player') as ExpoPlayer;
    await player.session.configure(player.id, args[1] as boolean, args[2] as boolean,
      args[3] as PlaybackInfo, args[4] as Controls);
    return null;
  };
  const createPlayer = (): number => {
    const player = new ExpoPlayer(context, video, cache);
    player.id = context.resources.retain('player', player, () => player.release());
    cache?.register(player.id);
    return player.id;
  };
  const command = (args: Object[]): null => {
    const player = context.resources.get(args[0] as number, 'player') as ExpoPlayer;
    return player.command(args[1] as string, args[2] as number);
  };
  const load = async (args: Object[]): Promise<null> => {
    const player = context.resources.get(args[0] as number, 'player') as ExpoPlayer;
    return await player.load(args[1] as MediaSource);
  };
  if (isInsideModuleDefinition()) {
    Class('NativePlayer', () => {
      Constructor((): ExpoPlayer => new ExpoPlayer(context, video, cache));
      Property(
        'playbackRate',
        (args: Object[]): number => (args[0] as ExpoPlayer).getPlaybackRate(),
        (args: Object[]): void => {
          (args[0] as ExpoPlayer).command('rate', args[1] as number);
        }
      );
      Property(
        'volume',
        (args: Object[]): number => (args[0] as ExpoPlayer).getVolume(),
        (args: Object[]): void => {
          (args[0] as ExpoPlayer).command('volume', args[1] as number);
        }
      );
      Property(
        'muted',
        (args: Object[]): boolean => (args[0] as ExpoPlayer).isMuted(),
        (args: Object[]): void => {
          (args[0] as ExpoPlayer).command('mute', (args[1] as boolean) ? 1 : 0);
        }
      );
      Property(
        'loop',
        (args: Object[]): boolean => (args[0] as ExpoPlayer).isLooping(),
        (args: Object[]): void => {
          (args[0] as ExpoPlayer).command('loop', (args[1] as boolean) ? 1 : 0);
        }
      );
      Property('playing', (args: Object[]): boolean => (args[0] as ExpoPlayer).isPlaying());
      Property(
        'currentTime',
        (args: Object[]): number => (args[0] as ExpoPlayer).getCurrentTime(),
        (args: Object[]): void => {
          (args[0] as ExpoPlayer).command('seek', args[1] as number);
        }
      );
      Property('duration', (args: Object[]): number => (args[0] as ExpoPlayer).getDuration());
      Property('status', (args: Object[]): string => (args[0] as ExpoPlayer).getStatus());
      Function('play', (args: Object[]): null => (args[0] as ExpoPlayer).command('play', 0));
      Function('pause', (args: Object[]): null => (args[0] as ExpoPlayer).command('pause', 0));
      Function('replay', (args: Object[]): null => {
        const self = args[0] as ExpoPlayer;
        self.command('seek', 0);
        return self.command('play', 0);
      });
      Function('seekBy', (args: Object[]): null => {
        const self = args[0] as ExpoPlayer;
        return self.command('seek', self.getCurrentTime() + (args[1] as number));
      });
      Function('setPlaybackRate', (args: Object[]): null =>
        (args[0] as ExpoPlayer).command('rate', args[1] as number)
      );
      Function('command', (args: Object[]): null =>
        (args[0] as ExpoPlayer).command(args[1] as string, args[2] as number)
      );
      AsyncFunction('load', async (args: Object[]): Promise<null> =>
        await (args[0] as ExpoPlayer).load(args[1] as MediaSource)
      );
      AsyncFunction('setPlaybackSession', async (args: Object[]): Promise<null> => {
        const self = args[0] as ExpoPlayer;
        await self.session.configure(
          self.id,
          args[1] as boolean,
          args[2] as boolean,
          args[3] as PlaybackInfo,
          args[4] as Controls
        );
        return null;
      });
    });
    AsyncFunction('setPlaybackSession', setPlaybackSession);
    Function('createPlayer', createPlayer);
    Function('command', command);
    AsyncFunction('load', load);
    return;
  }
  module.methods.set('setPlaybackSession', setPlaybackSession);
  module.syncMethods.set('createPlayer', createPlayer);
  module.syncMethods.set('command', command);
  module.methods.set('load', load);
}
