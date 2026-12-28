import { SharedObject, requireNativeModule, uuid } from 'expo-modules-core';
import { createHarmonyPlayerBase, type PlayerSource } from 'expo-modules-core/src/HarmonyPlayer';
import type {
  RecordingOptions,
  RecordingInput,
  RecordingStartOptions,
  AudioMode,
  AudioPlaylistLoopMode,
  AudioSource,
  AudioSourceInfo,
} from './Audio.types';
import type { AudioStreamEvents } from './AudioStream.types';
import type { RecordingEvents } from './AudioModule.types';
import { resolveSource } from './utils/resolveSource';

interface NativeRecorder {
  uri: string;
  getAvailableInputs(): RecordingInput[];
  getCurrentInput(): Promise<RecordingInput>;
  setInput(uid: string): Promise<void>;
  command(cmd: string): Promise<void>;
  release(): void;
}
interface NativeAudioStream {
  addListener(
    event: string,
    listener: (payload: { bytes: Uint8Array | number[]; timestamp: number }) => void
  ): { remove(): void };
  release(): void;
}
interface StreamOptions {
  sampleRate: number;
  channels: number;
  encoding: string;
}
const native = requireNativeModule<{
  prepareRecorder(options: Partial<RecordingOptions>): Promise<NativeRecorder>;
  requestNotificationPermissionsAsync(): Promise<unknown>;
  getRecordingPermissionsAsync(): Promise<unknown>;
  requestRecordingPermissionsAsync(): Promise<unknown>;
  startStream(options: StreamOptions, id: string): Promise<NativeAudioStream>;
}>('ExpoAudio');
const AudioPlayerBase = createHarmonyPlayerBase('ExpoAudio');
const players = new Set<Player>();
let active = true;
let mode: Partial<AudioMode> = {};
class Player extends AudioPlayerBase {
  override isAudioSamplingSupported = true;
  constructor(source: PlayerSource, interval = 500) {
    super('ExpoAudio', source, interval / 1000);
    this.staysActiveInBackground = mode.shouldPlayInBackground ?? false;
    players.add(this);
  }
  override play() {
    if (!active) throw new Error('Audio is inactive');
    if (mode.interruptionMode === 'doNotMix') for (const p of players) if (p !== this) p.pause();
    super.play();
  }
  override release() {
    players.delete(this);
    super.release();
  }
}

class Recorder extends SharedObject<RecordingEvents> {
  id = uuid.v4();
  uri: string | null = null;
  private handle?: NativeRecorder;
  private started = 0;
  private elapsed = 0;
  private paused = false;
  private commands = Promise.resolve();
  private timer?: ReturnType<typeof setTimeout>;
  private generation = 0;
  constructor(private options: Partial<RecordingOptions>) {
    super();
  }
  get isRecording() {
    return !!this.started;
  }
  get currentTime() {
    return (this.elapsed + (this.started ? Date.now() - this.started : 0)) / 1000;
  }
  getStatus() {
    return {
      canRecord: !!this.handle,
      isRecording: this.isRecording,
      durationMillis: Math.round(this.currentTime * 1000),
      mediaServicesDidReset: false,
      url: this.uri,
    };
  }
  async prepareToRecordAsync(options?: Partial<RecordingOptions>) {
    if (this.handle) throw new Error('Recording is already prepared');
    const version = ++this.generation;
    const handle = await native.prepareRecorder({ ...this.options, ...options });
    if (version !== this.generation) {
      handle.release();
      return;
    }
    this.handle = handle;
    this.uri = handle.uri;
    this.elapsed = 0;
    this.paused = false;
  }
  private ensureRecorder(): NativeRecorder {
    if (!this.handle) throw new Error('Recorder is not prepared');
    return this.handle;
  }
  getAvailableInputs() {
    return this.ensureRecorder().getAvailableInputs();
  }
  async getCurrentInput() {
    return await this.ensureRecorder().getCurrentInput();
  }
  setInput(uid: string) {
    const rec = this.ensureRecorder();
    if (!rec.getAvailableInputs().some((input) => input.uid === uid))
      throw new Error('Unknown recording input');
    const task = this.commands.then(() => rec.setInput(uid));
    this.commands = task.catch((e) => this.report(e));
    return task;
  }
  private report(error?: unknown) {
    this.emit('recordingStatusUpdate', {
      id: this.id,
      isFinished: !error,
      hasError: !!error,
      error: error ? String(error) : null,
      url: this.uri,
    });
  }
  private run(command: string) {
    const recording = this.handle;
    if (!recording) throw new Error('Recorder is not prepared');
    const task = this.commands.then(async () => {
      if (this.handle !== recording) return;
      await recording.command(command);
      if (command === 'start' || command === 'resume') {
        this.started = Date.now();
        this.paused = false;
      } else {
        if (this.started) this.elapsed += Date.now() - this.started;
        this.started = 0;
        this.paused = command === 'pause';
      }
    });
    this.commands = task.catch((error) => this.report(error));
    return task;
  }
  record(options: RecordingStartOptions = {}) {
    this.ensureRecorder();
    if (
      options.forDuration != null &&
      (!Number.isFinite(options.forDuration) || options.forDuration <= 0)
    )
      throw new RangeError('Expected a positive duration');
    if (options.atTime != null && (!Number.isFinite(options.atTime) || options.atTime < 0))
      throw new RangeError('Expected a non-negative recording time');
    clearTimeout(this.timer);
    const start = () => {
      void this.run(this.paused ? 'resume' : 'start');
      if (options.forDuration != null)
        this.timer = setTimeout(() => {
          void this.stop().catch(() => {});
        }, options.forDuration * 1000);
    };
    if (options.atTime) this.timer = setTimeout(start, options.atTime * 1000);
    else start();
  }
  pause() {
    clearTimeout(this.timer);
    void this.run('pause');
  }
  async stop() {
    clearTimeout(this.timer);
    await this.run('stop');
    this.handle?.release();
    this.handle = undefined;
    this.report();
  }
  recordForDuration(seconds: number) {
    this.record({ forDuration: seconds });
  }
  startRecordingAtTime(seconds: number) {
    this.record({ atTime: seconds });
  }
  override release() {
    this.generation++;
    clearTimeout(this.timer);
    this.handle?.release();
    this.handle = undefined;
    this.started = 0;
    super.release();
  }
}

class Stream extends SharedObject<AudioStreamEvents> {
  readonly id = uuid.v4();
  isStreaming = false;
  private version = 0;
  private handle?: { release(): void };
  private sub?: { remove(): void };
  constructor(private options: StreamOptions) {
    super();
  }
  get sampleRate() {
    return this.options.sampleRate;
  }
  get channels() {
    return this.options.channels;
  }
  async start() {
    if (this.isStreaming) return;
    const version = ++this.version;
    const emitBuffer = ({ bytes, timestamp }: { bytes: Uint8Array | number[]; timestamp: number }) => {
      const data = bytes instanceof Uint8Array ? bytes.slice().buffer : Uint8Array.from(bytes).buffer;
      this.emit('audioStreamBuffer', {
        data,
        timestamp,
        channels: this.channels,
        sampleRate: this.sampleRate,
      });
    };
    const started = await native.startStream(this.options, this.id);
    if (version !== this.version) {
      started.release();
      return;
    }
    this.sub = started.addListener('audioStreamBuffer', emitBuffer);
    this.handle = started;
    this.isStreaming = true;
    this.emit('audioStreamStatus', { isStreaming: true });
  }
  stop() {
    this.version++;
    this.sub?.remove();
    this.sub = undefined;
    this.handle?.release();
    this.handle = undefined;
    this.isStreaming = false;
    this.emit('audioStreamStatus', { isStreaming: false });
  }
  override release() {
    this.stop();
    super.release();
  }
}

class Playlist extends SharedObject<Record<string, (value: unknown) => void>> {
  readonly id = uuid.v4();
  private player: Player;
  private destroyed = false;
  currentIndex = 0;
  private items: PlayerSource[];
  constructor(
    items: PlayerSource[] = [],
    interval = 500,
    public loop: AudioPlaylistLoopMode = 'none'
  ) {
    super();
    this.items = items.slice();
    this.player = new Player(this.items[0] ?? null, interval);
    this.player.addListener('playbackStatusUpdate', () =>
      this.emit('playlistStatusUpdate', this.currentStatus)
    );
    this.player.addListener('playToEnd', () => {
      if (this.destroyed) return;
      if (this.loop === 'single') this.player.replay();
      else if (this.currentIndex + 1 < this.items.length || this.loop === 'all') {
        this.next();
        this.play();
      }
    });
  }
  private ensureActive() {
    if (this.destroyed) throw new Error('AudioPlaylist has been released');
  }
  get sources(): AudioSourceInfo[] {
    return this.items.map((item) => ({
      uri: item?.uri,
      name: (item as { name?: string } | null)?.name,
    }));
  }
  get currentStatus() {
    return {
      ...this.player.currentStatus,
      id: this.id,
      currentIndex: this.currentIndex,
      trackCount: this.items.length,
      loop: this.loop,
      muted: this.player.muted,
    };
  }
  get trackCount() {
    return this.items.length;
  }
  get playing() {
    return this.player.playing;
  }
  get currentTime() {
    return this.player.currentTime;
  }
  get duration() {
    return this.player.duration;
  }
  get isLoaded() {
    return this.player.isLoaded;
  }
  get isBuffering() {
    return this.player.isBuffering;
  }
  get volume() {
    return this.player.volume;
  }
  set volume(v: number) {
    this.ensureActive();
    this.player.volume = v;
  }
  get muted() {
    return this.player.muted;
  }
  set muted(v: boolean) {
    this.ensureActive();
    this.player.muted = v;
  }
  get playbackRate() {
    return this.player.playbackRate;
  }
  set playbackRate(v: number) {
    this.ensureActive();
    this.player.playbackRate = v;
  }
  play() {
    this.ensureActive();
    this.player.play();
  }
  pause() {
    this.ensureActive();
    this.player.pause();
  }
  seekTo(value: number) {
    this.ensureActive();
    return this.player.seekTo(value);
  }
  skipTo(index: number) {
    this.ensureActive();
    if (!Number.isInteger(index) || index < 0 || index >= this.items.length)
      throw new RangeError('Invalid playlist index');
    const previousIndex = this.currentIndex;
    this.currentIndex = index;
    this.player.replace(this.items[index]!);
    this.emit('trackChanged', { previousIndex, currentIndex: index });
  }
  next() {
    this.ensureActive();
    if (!this.trackCount) return;
    if (this.currentIndex + 1 < this.trackCount) {
      this.skipTo(this.currentIndex + 1);
    } else if (this.loop === 'all') {
      this.skipTo(0);
    }
  }
  previous() {
    this.ensureActive();
    if (!this.trackCount) return;
    if (this.currentIndex > 0) {
      this.skipTo(this.currentIndex - 1);
    } else if (this.loop === 'all') {
      this.skipTo(this.trackCount - 1);
    }
  }
  add(source: AudioSource) {
    this.insert(source, this.trackCount);
  }
  insert(source: AudioSource, index: number) {
    this.ensureActive();
    if (!Number.isInteger(index) || index < 0 || index > this.trackCount)
      throw new RangeError('Invalid playlist index');
    const resolved = (resolveSource(source) ?? null) as PlayerSource;
    this.items.splice(index, 0, resolved);
    if (this.trackCount === 1) this.skipTo(0);
    else if (index <= this.currentIndex) this.currentIndex++;
  }
  remove(index: number) {
    this.ensureActive();
    if (!Number.isInteger(index) || index < 0 || index >= this.trackCount)
      throw new RangeError('Invalid playlist index');
    this.items.splice(index, 1);
    if (!this.trackCount) this.clear();
    else if (index === this.currentIndex) this.skipTo(Math.min(index, this.trackCount - 1));
    else if (index < this.currentIndex) this.currentIndex--;
  }
  clear() {
    this.ensureActive();
    this.items = [];
    this.currentIndex = 0;
    this.player.replace(null);
  }
  destroy() {
    this.release();
  }
  override release() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.player.release();
    super.release();
  }
}
const preloaded = new Map<string, Player>();
export default {
  AudioPlayer: Player,
  AudioRecorder: Recorder,
  AudioPlaylist: Playlist,
  AudioStream: Stream,
  getRecordingPermissionsAsync: native.getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync: native.requestRecordingPermissionsAsync,
  requestNotificationPermissionsAsync: native.requestNotificationPermissionsAsync,
  async setIsAudioActiveAsync(value: boolean) {
    active = value;
    if (!active) for (const player of players) player.pause();
  },
  async setAudioModeAsync(next: Partial<AudioMode>) {
    mode = { ...mode, ...next };
    if (next.shouldPlayInBackground !== undefined)
      for (const player of players) player.staysActiveInBackground = next.shouldPlayInBackground;
  },
  async preload(source: PlayerSource) {
    if (source?.uri && !preloaded.has(source.uri)) preloaded.set(source.uri, new Player(source));
  },
  async getPreloadedSources() {
    return [...preloaded.keys()];
  },
  async clearPreloadedSource(source: PlayerSource) {
    if (source?.uri) {
      preloaded.get(source.uri)?.release();
      preloaded.delete(source.uri);
    }
  },
  async clearAllPreloadedSources() {
    for (const player of preloaded.values()) player.release();
    preloaded.clear();
  },
};
