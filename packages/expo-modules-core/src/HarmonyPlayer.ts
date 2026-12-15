import { DeviceEventEmitter } from 'react-native';
import { SharedObject } from './SharedObject';
import { requireNativeModule } from './requireNativeModule';

export type PlayerSource = {
  uri?: string;
  headers?: Record<string, string>;
  useCaching?: boolean;
  contentType?: string;
  drm?: object;
} | null;
type Update = {
  state: string;
  duration: number;
  position: number;
  width: number;
  height: number;
  error?: string;
  buffered?: number;
  buffering?: boolean;
  live?: boolean;
};
interface PlayerApi {
  createPlayer(): number;
  command(id: number, action: string, value: number): void;
  load(id: number, source: PlayerSource): Promise<void>;
}
const Base = SharedObject as unknown as new (
  id: number
) => InstanceType<typeof SharedObject<Record<string, (value: any) => void>>>;
export class HarmonyPlayer extends Base {
  readonly id: string;
  private readonly token: number;
  private readonly api: PlayerApi;
  private readonly listener: { remove(): void };
  private _loop = false;
  private _muted = false;
  private _volume = 1;
  private _rate = 1;
  private _time = 0;
  private lastUpdate = 0;
  private buffered = -1;
  private buffering = false;
  private released = false;
  private version = 0;
  private error: string | null = null;
  protected source: PlayerSource = null;
  playing = false;
  duration = 0;
  status = 'idle';
  videoTrack: {
    id: string;
    isSupported: boolean;
    mimeType: string | null;
    size: { width: number; height: number };
    url: string | null;
  } | null = null;
  timeUpdateEventInterval = 0;
  shouldCorrectPitch = true;
  preservesPitch = true;
  isAudioSamplingSupported = false;
  isLive = false;
  currentLiveTimestamp = null;
  currentOffsetFromLive = null;
  availableSubtitleTracks = [];
  availableAudioTracks = [];
  audioTrack = null;
  subtitleTrack = null;
  constructor(name: string, source: PlayerSource, interval = 0) {
    const api = requireNativeModule<PlayerApi>(name);
    const id = api.createPlayer();
    super(id);
    this.id = String(id);
    this.token = id;
    this.api = api;
    this.timeUpdateEventInterval = interval;
    this.listener = DeviceEventEmitter.addListener('expo:player:' + id, (event: Update) =>
      this.update(event)
    );
    if (source) this.replace(source);
  }
  private change(status: string, error?: string) {
    const oldStatus = this.status;
    this.status = status;
    this.error = error ?? null;
    if (status !== oldStatus)
      this.emit('statusChange', {
        status,
        oldStatus,
        error: error ? { message: error } : undefined,
      });
  }
  private update(e: Update) {
    if (this.released) return;
    const oldIsPlaying = this.playing;
    this.duration = e.duration;
    this._time = e.position;
    this.buffered = e.buffered ?? -1;
    this.buffering = !!e.buffering;
    this.isLive = !!e.live;
    if (
      (e.state === 'prepared' || e.state === 'size') &&
      e.width > 0 &&
      e.height > 0 &&
      (this.videoTrack?.size.width !== e.width || this.videoTrack?.size.height !== e.height)
    ) {
      const oldVideoTrack = this.videoTrack;
      this.videoTrack = {
        id: '0',
        isSupported: true,
        mimeType: null,
        url: this.source?.uri ?? null,
        size: { width: e.width, height: e.height },
      };
      this.emit('videoTrackChange', { videoTrack: this.videoTrack, oldVideoTrack });
    }
    if (e.state === 'error') {
      this.playing = false;
      this.change('error', e.error);
    }
    if (e.state === 'prepared') {
      this.change('readyToPlay');
      this.emit('sourceLoad', {
        videoSource: this.source,
        duration: e.duration,
        availableVideoTracks: this.availableVideoTracks,
        availableAudioTracks: [],
        availableSubtitleTracks: [],
      });
    }
    if (e.state === 'playing') this.playing = true;
    if (e.state === 'paused' || e.state === 'completed' || e.state === 'stopped')
      this.playing = false;
    if (oldIsPlaying !== this.playing)
      this.emit('playingChange', { isPlaying: this.playing, oldIsPlaying });
    if (e.state === 'completed') this.emit('playToEnd', undefined);
    if (e.state === 'frame') this.emit('firstFrameRender', undefined);
    const now = Date.now();
    if (e.state === 'time' || e.state === 'seek') {
      if (
        this.timeUpdateEventInterval <= 0 ||
        (e.state !== 'seek' && now - this.lastUpdate < this.timeUpdateEventInterval * 1000)
      )
        return;
      this.lastUpdate = now;
      this.emit('timeUpdate', {
        currentTime: e.position,
        bufferedPosition: this.bufferedPosition,
        currentLiveTimestamp: null,
        currentOffsetFromLive: null,
      });
    }
    this.emit('playbackStatusUpdate', {
      ...this.currentStatus,
      didJustFinish: e.state === 'completed',
    });
  }
  private send(name: string, value = 0) {
    if (this.released) throw new Error('Released media player');
    this.api.command(this.token, name, value);
  }
  get currentStatus() {
    return {
      id: this.id,
      currentTime: this.currentTime,
      duration: this.duration,
      playing: this.playing,
      loop: this.loop,
      mute: this.muted,
      playbackState: this.status,
      timeControlStatus: this.playing ? 'playing' : 'paused',
      reasonForWaitingToPlay: '',
      isBuffering: this.isBuffering,
      isLoaded: this.isLoaded,
      playbackRate: this.playbackRate,
      shouldCorrectPitch: this.shouldCorrectPitch,
      didJustFinish: false,
      isLive: this.isLive,
      currentOffsetFromLive: null,
      error: this.error,
    };
  }
  get availableVideoTracks() {
    return this.videoTrack ? [this.videoTrack] : [];
  }
  get bufferedPosition() {
    if (!this.isLoaded) return -1;
    if (!/^https?:/i.test(this.source?.uri ?? '')) return this.duration;
    return this.buffered < 0
      ? -1
      : Math.min(this.duration || Infinity, Math.max(this._time, this.buffered));
  }
  get paused() {
    return !this.playing;
  }
  get isLoaded() {
    return this.status === 'readyToPlay';
  }
  get isBuffering() {
    return this.status === 'loading' || this.buffering;
  }
  get loop() {
    return this._loop;
  }
  set loop(value: boolean) {
    this.send('loop', Number(value));
    this._loop = value;
  }
  get muted() {
    return this._muted;
  }
  set muted(value: boolean) {
    const oldMuted = this._muted;
    this.send('mute', Number(value));
    this._muted = value;
    this.emit('mutedChange', { muted: value, oldMuted });
  }
  get volume() {
    return this._volume;
  }
  set volume(value: number) {
    const oldVolume = this._volume;
    if (!Number.isFinite(value) || value < 0 || value > 1)
      throw new RangeError('Expected volume from 0 to 1');
    this.send('volume', value);
    this._volume = value;
    this.emit('volumeChange', { volume: this.volume, oldVolume });
  }
  get currentTime() {
    return this._time;
  }
  set currentTime(value: number) {
    if (!Number.isFinite(value)) throw new RangeError('Invalid seek position');
    const target = Math.min(this.duration || Infinity, Math.max(0, value));
    this.send('seek', target);
    this._time = target;
  }
  get playbackRate() {
    return this._rate;
  }
  set playbackRate(value: number) {
    const oldPlaybackRate = this._rate;
    if (!Number.isFinite(value) || value < 0.125 || value > 4)
      throw new RangeError('Expected rate between 0.125 and 4');
    this.send('rate', value);
    this._rate = value;
    this.emit('playbackRateChange', { playbackRate: this._rate, oldPlaybackRate });
  }
  play() {
    this.send('play');
  }
  pause() {
    this.send('pause');
  }
  replay() {
    this.currentTime = 0;
    this.play();
  }
  seekBy(delta: number) {
    this.currentTime += delta;
  }
  async seekTo(time: number) {
    this.currentTime = time;
  }
  setPlaybackRate(rate: number) {
    this.playbackRate = rate;
  }
  replace(source: PlayerSource) {
    void this.replaceAsync(source).catch(() => {});
  }
  async replaceAsync(source: PlayerSource) {
    if (this.released) throw new Error('Released media player');
    const previous = this.source;
    const token = ++this.version;
    this.source = source;
    this.duration = 0;
    this.lastUpdate = 0;
    this.buffered = -1;
    this.buffering = false;
    this.isLive = false;
    const oldVideoTrack = this.videoTrack;
    this.videoTrack = null;
    if (oldVideoTrack) this.emit('videoTrackChange', { videoTrack: null, oldVideoTrack });
    const wasPlaying = this.playing;
    this._time = 0;
    this.playing = false;
    if (wasPlaying) this.emit('playingChange', { isPlaying: false, oldIsPlaying: true });
    this.change(source ? 'loading' : 'idle');
    this.emit('sourceChange', { source, oldSource: previous });
    try {
      await this.api.load(this.token, source);
    } catch (error) {
      if (token === this.version && !this.released) this.change('error', String(error));
      throw error;
    }
  }
  override release() {
    if (this.released) return;
    this.released = true;
    this.listener.remove();
    super.release();
  }
  remove() {
    this.release();
  }
}
