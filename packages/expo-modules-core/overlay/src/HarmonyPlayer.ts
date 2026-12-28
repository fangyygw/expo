import { requireNativeModule } from './requireNativeModule';

export type PlayerSource = {
  metadata?: { title?: string; artist?: string; artwork?: string };
  uri?: string;
  headers?: Record<string, string>;
  useCaching?: boolean;
  contentType?: string;
  drm?: object;
} | null;

type MediaTrack = { id?: string; language: string; label: string; name?: string };
type TrackInfo = MediaTrack & { id: string; selected: boolean };
type VideoTrack = {
  id: string;
  isSupported: boolean;
  mimeType: string | null;
  size: { width: number; height: number };
  url: string | null;
};
type Update = {
  audioTracks?: TrackInfo[];
  subtitleTracks?: TrackInfo[];
  state: string;
  duration: number;
  position: number;
  width: number;
  height: number;
  error?: string;
  buffered?: number;
  buffering?: boolean;
  live?: boolean;
  samples?: number[];
  muted?: boolean;
  rate?: number;
};

interface NativePlayerInstance {
  __expo_shared_object_id__?: number;
  playing: boolean;
  duration: number;
  status: string;
  loop: boolean;
  muted: boolean;
  volume: number;
  currentTime: number;
  playbackRate: number;
  command(action: string, value: number): void;
  load(source: PlayerSource): Promise<void>;
  setPlaybackSession(
    active: boolean,
    background: boolean,
    metadata: object,
    options: object
  ): Promise<void>;
  addListener(event: string, listener: (value: any) => void): { remove(): void };
  emit(event: string, payload: any): void;
  release(): void;
}

interface PlayerApi {
  NativePlayer: new () => NativePlayerInstance;
}

export function createHarmonyPlayerBase(name: string) {
  const api = requireNativeModule<PlayerApi>(name);
  const NativeBase = api.NativePlayer;
  if (!NativeBase) {
    throw new Error(`Native module "${name}" does not expose NativePlayer`);
  }

  class NativeHarmonyPlayer extends NativeBase {
    readonly id: string;
    private readonly token: number;
    private readonly listener: { remove(): void };
    private _loop = false;
    private _muted = false;
    private _volume = 1;
    private _rate = 1;
    private _time = 0;
    private _playing = false;
    private _duration = 0;
    private _status = 'idle';
    private lastUpdate = 0;
    private buffered = -1;
    private buffering = false;
    private released = false;
    private lockControls = false;
    private backgroundEnabled = false;
    private metadata?: object;
    private controlOptions: object = {};
    private version = 0;
    private error: string | null = null;
    protected source: PlayerSource = null;
    videoTrack: VideoTrack | null = null;
    timeUpdateEventInterval = 0;
    shouldCorrectPitch = true;
    preservesPitch = true;
    isAudioSamplingSupported = false;
    isLive = false;
    currentLiveTimestamp = null;
    currentOffsetFromLive = null;
    private audioTracks: MediaTrack[] = [];
    private subtitles: MediaTrack[] = [];
    private selectedAudio: MediaTrack | null = null;
    private selectedSubtitle: MediaTrack | null = null;

    constructor(moduleName: string, source: PlayerSource, interval = 0) {
      super();
      void moduleName;
      this.token = this.__expo_shared_object_id__ ?? 0;
      this.id = String(this.token);
      this.timeUpdateEventInterval = interval;
      this.listener = this.addListener('__playerUpdate', (event: Update) => this.update(event));
      if (source) this.replace(source);
    }

    private sessionChanged() {
      if (this.released) throw new Error('Released media player');
      return super.setPlaybackSession(
        this.lockControls,
        this.backgroundEnabled,
        this.metadata ?? this.source?.metadata ?? {},
        this.controlOptions
      );
    }
    private syncSession() {
      this.sessionChanged().catch((error) => {
        if (!this.released) this.emit('playbackSessionError', { message: String(error) });
      });
    }
    setActiveForLockScreen(active: boolean, metadata?: object, options?: object) {
      this.lockControls = active;
      this.metadata = active ? metadata : undefined;
      this.controlOptions = options ?? {};
      this.syncSession();
    }
    updateLockScreenMetadata(metadata: object) {
      this.metadata = metadata;
      if (this.lockControls) this.syncSession();
    }
    clearLockScreenControls() {
      this.setActiveForLockScreen(false);
    }
    get showNowPlayingNotification() {
      return this.lockControls;
    }
    set showNowPlayingNotification(value: boolean) {
      this.setActiveForLockScreen(value);
    }
    get staysActiveInBackground() {
      return this.backgroundEnabled;
    }
    set staysActiveInBackground(value: boolean) {
      if (value === this.backgroundEnabled) return;
      this.backgroundEnabled = value;
      this.syncSession();
    }
    override get playing() {
      return this._playing;
    }
    override set playing(value: boolean) {
      this._playing = value;
    }
    override get duration() {
      return this._duration;
    }
    override set duration(value: number) {
      this._duration = value;
    }
    override get status() {
      return this._status;
    }
    override set status(value: string) {
      this._status = value;
    }
    get availableAudioTracks() {
      return this.audioTracks.slice();
    }
    get availableSubtitleTracks() {
      return this.subtitles.slice();
    }
    get audioTrack() {
      return this.selectedAudio;
    }
    set audioTrack(value: MediaTrack | null) {
      this.chooseTrack('audioTrack', this.audioTracks, value);
    }
    get subtitleTrack() {
      return this.selectedSubtitle;
    }
    set subtitleTrack(value: MediaTrack | null) {
      this.chooseTrack('subtitleTrack', this.subtitles, value);
    }
    private chooseTrack(kind: string, choices: MediaTrack[], value: MediaTrack | null) {
      if (value === null) {
        if (choices.length) this.send(kind, -1);
        return;
      }
      const item = choices.find((track) => track.id === value.id);
      if (!item?.id) throw new RangeError('Track does not belong to the current source');
      this.send(kind, Number(item.id));
    }
    private updateTracks(audio: TrackInfo[], subtitles: TrackInfo[]) {
      const tracks = (items: TrackInfo[]) =>
        items.map(({ id, language, label, name: trackName }) => ({
          id,
          language,
          label,
          name: trackName,
        }));
      const oldAudioTrack = this.selectedAudio;
      const oldSubtitleTrack = this.selectedSubtitle;
      const oldAvailableAudioTracks = this.audioTracks;
      const oldAvailableSubtitleTracks = this.subtitles;
      const nextAudio = tracks(audio);
      const nextSubtitles = tracks(subtitles);
      const audioChanged = JSON.stringify(nextAudio) !== JSON.stringify(oldAvailableAudioTracks);
      const subtitleChanged =
        JSON.stringify(nextSubtitles) !== JSON.stringify(oldAvailableSubtitleTracks);
      if (audioChanged) this.audioTracks = nextAudio;
      if (subtitleChanged) this.subtitles = nextSubtitles;
      this.selectedAudio = this.audioTracks[audio.findIndex((item) => item.selected)] ?? null;
      this.selectedSubtitle =
        this.subtitles[subtitles.findIndex((item) => item.selected)] ?? null;
      if (audioChanged)
        this.emit('availableAudioTracksChange', {
          availableAudioTracks: this.availableAudioTracks,
          oldAvailableAudioTracks,
        });
      if (subtitleChanged)
        this.emit('availableSubtitleTracksChange', {
          availableSubtitleTracks: this.availableSubtitleTracks,
          oldAvailableSubtitleTracks,
        });
      if (this.selectedAudio?.id !== oldAudioTrack?.id)
        this.emit('audioTrackChange', { audioTrack: this.audioTrack, oldAudioTrack });
      if (this.selectedSubtitle?.id !== oldSubtitleTrack?.id)
        this.emit('subtitleTrackChange', { subtitleTrack: this.subtitleTrack, oldSubtitleTrack });
    }
    private change(status: string, error?: string) {
      const oldStatus = this._status;
      this._status = status;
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
      if (e.state === 'rate') {
        if (typeof e.rate === 'number' && Number.isFinite(e.rate) && e.rate !== this._rate) {
          const oldPlaybackRate = this._rate;
          this._rate = e.rate;
          this.emit('playbackRateChange', { playbackRate: this._rate, oldPlaybackRate });
        }
        return;
      }
      if (e.state === 'sample') {
        if (e.samples && e.samples.length > 0) {
          this.emit('audioSampleUpdate', {
            channels: [{ frames: e.samples }],
            timestamp: e.position,
          });
        }
        return;
      }
      if (e.state === 'mute') {
        if (typeof e.muted === 'boolean' && e.muted !== this._muted) {
          const oldMuted = this._muted;
          this._muted = e.muted;
          this.emit('mutedChange', { muted: this._muted, oldMuted });
        }
        return;
      }
      const oldIsPlaying = this._playing;
      this._duration = e.duration;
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
        this._playing = false;
        this.change('error', e.error);
      }
      if (e.audioTracks && e.subtitleTracks) this.updateTracks(e.audioTracks, e.subtitleTracks);
      if (e.state === 'trackError') console.warn('Unable to change video track:', e.error);
      if (e.state === 'prepared') {
        this.change('readyToPlay');
        this.emit('sourceLoad', {
          videoSource: this.source,
          duration: e.duration,
          availableVideoTracks: this.availableVideoTracks,
          availableAudioTracks: this.availableAudioTracks,
          availableSubtitleTracks: this.availableSubtitleTracks,
        });
      }
      if (e.state === 'playing') this._playing = true;
      if (e.state === 'paused' || e.state === 'completed' || e.state === 'stopped')
        this._playing = false;
      if (oldIsPlaying !== this._playing)
        this.emit('playingChange', { isPlaying: this._playing, oldIsPlaying });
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
    private send(action: string, value = 0) {
      if (this.released) throw new Error('Released media player');
      super.command(action, value);
    }
    get currentStatus() {
      return {
        id: this.id,
        currentTime: this.currentTime,
        duration: this._duration,
        playing: this._playing,
        loop: this._loop,
        mute: this._muted,
        playbackState: this._status,
        timeControlStatus: this._playing ? 'playing' : 'paused',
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
      if (!/^https?:/i.test(this.source?.uri ?? '')) return this._duration;
      return this.buffered < 0
        ? -1
        : Math.min(this._duration || Infinity, Math.max(this._time, this.buffered));
    }
    get paused() {
      return !this._playing;
    }
    get isLoaded() {
      return this._status === 'readyToPlay';
    }
    get isBuffering() {
      return this._status === 'loading' || this.buffering;
    }
    override get loop() {
      return this._loop;
    }
    override set loop(value: boolean) {
      this.send('loop', Number(value));
      this._loop = value;
    }
    override get muted() {
      return this._muted;
    }
    override set muted(value: boolean) {
      const oldMuted = this._muted;
      this.send('mute', Number(value));
      this._muted = value;
      this.emit('mutedChange', { muted: value, oldMuted });
    }
    override get volume() {
      return this._volume;
    }
    override set volume(value: number) {
      const oldVolume = this._volume;
      if (!Number.isFinite(value) || value < 0 || value > 1)
        throw new RangeError('Expected volume from 0 to 1');
      this.send('volume', value);
      this._volume = value;
      this.emit('volumeChange', { volume: this._volume, oldVolume });
    }
    override get currentTime() {
      return this._time;
    }
    override set currentTime(value: number) {
      if (!Number.isFinite(value)) throw new RangeError('Invalid seek position');
      const target = Math.min(this._duration || Infinity, Math.max(0, value));
      this.send('seek', target);
      this._time = target;
    }
    override get playbackRate() {
      return this._rate;
    }
    override set playbackRate(value: number) {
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
    setAudioSamplingEnabled(enabled: boolean) {
      this.send('sample', Number(!!enabled));
    }
    replace(source: PlayerSource) {
      void this.replaceAsync(source).catch(() => {});
    }
    async replaceAsync(source: PlayerSource) {
      if (this.released) throw new Error('Released media player');
      const previous = this.source;
      const token = ++this.version;
      this.source = source;
      if (this.lockControls || this.backgroundEnabled) this.syncSession();
      this._duration = 0;
      this.lastUpdate = 0;
      this.buffered = -1;
      this.buffering = false;
      this.isLive = false;
      const oldVideoTrack = this.videoTrack;
      this.videoTrack = null;
      this.updateTracks([], []);
      if (oldVideoTrack) this.emit('videoTrackChange', { videoTrack: null, oldVideoTrack });
      const wasPlaying = this._playing;
      this._time = 0;
      this._playing = false;
      if (wasPlaying) this.emit('playingChange', { isPlaying: false, oldIsPlaying: true });
      this.change(source ? 'loading' : 'idle');
      this.emit('sourceChange', { source, oldSource: previous });
      try {
        await super.load(source);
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

  return NativeHarmonyPlayer;
}

export type HarmonyPlayer = InstanceType<ReturnType<typeof createHarmonyPlayerBase>>;
