import { media } from '@kit.MediaKit';
import { fileIo as fs } from '@kit.CoreFileKit';
import { ExpoModuleContext, ExpoModule, ExpoError, rawAssetPath } from './ExpoModule';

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

export interface PlaybackObserver {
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

  constructor(state: string, player: media.AVPlayer, error?: string) {
    this.state = state;
    this.duration = Math.max(0, player.duration) / 1000;
    this.position = Math.max(0, player.currentTime) / 1000;
    this.width = player.width;
    this.height = player.height;
    this.error = error;
  }
}

export class ExpoPlayer {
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

  constructor(context: ExpoModuleContext, video: boolean, cache?: MediaCache) {
    this.cache = cache;
    this.context = context;
    this.video = video;
  }

  public subscribe(observer: PlaybackObserver): void {
    if (this.disposed) throw new ExpoError('ERR_PLAYER_DISPOSED', 'Released player');
    this.observers.add(observer);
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
      event.buffered = this.buffered;
      event.buffering = this.buffering;
      event.live = this.ready && this.player.duration < 0;
      this.context.emit('expo:player:' + this.id, event);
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
    if (!/^(?:https?:|asset:|rawfile:|resource:|file:|datashare:|\/)/i.test(this.uri)) {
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
        this.preparing = false;
        this.ready = true;
        this.configure(player);
        if (this.startTime > 0) player.seek(this.startTime, media.SeekMode.SEEK_CLOSEST);
        if (this.playing) player.play().catch((err: Error) => this.failed(err));
      }
      if (state === 'completed' && !this.loop) this.playing = false;
      this.notify(state);
    });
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
    player.on('startRenderFrame', () => {
      if (player === this.player) this.notify('frame');
    });
    const cached = this.cache?.resolve(this.id, source);
    if (cached) this.uri = cached;
    if (/^https?:\/\//i.test(this.uri)) {
      if (source.headers) {
        const remote = media.createMediaSourceWithUrl(this.uri, source.headers);
        await player.setMediaSource(remote);
      } else {
        player.url = this.uri;
      }
    } else if (/^(asset:|rawfile:|resource:)/.test(this.uri)) {
      this.raw = rawAssetPath(this.uri);
      const fd = this.context.ability.resourceManager.getRawFdSync(this.raw);
      player.fdSrc = {fd: fd.fd, offset: fd.offset, length: fd.length};
    } else {
      this.file = fs.openSync(this.uri, fs.OpenMode.READ_ONLY);
      player.fdSrc = {fd: this.file.fd, offset: 0, length: fs.statSync(this.file.fd).size};
    }
    return null;
  }

  public command(action: string, value: number): null {
    const player = this.player;
    switch (action) {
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
      case 'mute': this.muted = !!value; break;
      case 'volume': this.gain = Math.max(0, Math.min(1, value)); break;
      case 'loop': this.loop = !!value; break;
      case 'rate':
        if (!Number.isFinite(value) || value < 0.125 || value > 4) {
          throw new ExpoError('ERR_PLAYBACK_RATE', 'Expected a rate between 0.125 and 4');
        }
        if (player && this.ready) player.setPlaybackRate(value);
        this.speed = value;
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
    this.cache?.unregister(this.id);
    this.observers.forEach((observer: PlaybackObserver) => observer.onPlayback('released', 0, 0, 0, 0));
    this.observers.clear();
    this.cleanup().catch((err: Error) => console.warn(err.message));
  }

  private async cleanup(): Promise<void> {
    const player = this.player;
    const file = this.file;
    const raw = this.raw;
    this.player = undefined;
    this.file = undefined;
    this.raw = '';
    this.ready = false;
    this.preparing = false;
    this.buffered = -1;
    this.buffering = false;
    try {
      await player?.release();
    } finally {
      if (file) fs.closeSync(file);
      if (raw) this.context.ability.resourceManager.closeRawFdSync(raw);
    }
  }
}

export function bindPlayer(module: ExpoModule, context: ExpoModuleContext, video: boolean, cache?: MediaCache): void {
  module.syncMethods.set('createPlayer', () => {
    const player = new ExpoPlayer(context, video, cache);
    player.id = context.resources.retain('player', player, () => player.release());
    cache?.register(player.id);
    return player.id;
  });
  module.syncMethods.set('command', (args: Object[]) => {
    const player = context.resources.get(args[0] as number, 'player') as ExpoPlayer;
    return player.command(args[1] as string, args[2] as number);
  });
  module.methods.set('load', (args: Object[]) => {
    const player = context.resources.get(args[0] as number, 'player') as ExpoPlayer;
    return player.load(args[1] as MediaSource);
  });
}
