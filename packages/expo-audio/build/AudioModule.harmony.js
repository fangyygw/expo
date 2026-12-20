import { DeviceEventEmitter } from 'react-native';
import { SharedObject, requireNativeModule, uuid } from 'expo-modules-core';
import { HarmonyPlayer } from 'expo-modules-core/src/HarmonyPlayer';
import { resolveSource } from './utils/resolveSource';
const native = requireNativeModule('ExpoAudio');
const Token = SharedObject;
const players = new Set();
let active = true;
let mode = {};
class Player extends HarmonyPlayer {
    constructor(source, interval = 500) {
        super('ExpoAudio', source, interval / 1000);
        this.staysActiveInBackground = mode.shouldPlayInBackground ?? false;
        players.add(this);
    }
    setAudioSamplingEnabled(_enabled) {
        // Audio sampling is not supported on HarmonyOS AVPlayer (`isAudioSamplingSupported === false`).
    }
    play() {
        if (!active)
            throw new Error('Audio is inactive');
        if (mode.interruptionMode === 'doNotMix')
            for (const p of players)
                if (p !== this)
                    p.pause();
        super.play();
    }
    release() {
        players.delete(this);
        super.release();
    }
}
class Recorder extends SharedObject {
    options;
    id = uuid.v4();
    uri = null;
    handle;
    token;
    started = 0;
    elapsed = 0;
    paused = false;
    commands = Promise.resolve();
    timer;
    generation = 0;
    constructor(options) {
        super();
        this.options = options;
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
    async prepareToRecordAsync(options) {
        if (this.handle)
            throw new Error('Recording is already prepared');
        const version = ++this.generation;
        const handle = await native.prepareRecorder({ ...this.options, ...options });
        const token = new Token(handle.id);
        if (version !== this.generation) {
            token.release();
            return;
        }
        this.handle = handle;
        this.token = token;
        this.uri = handle.uri;
        this.elapsed = 0;
        this.paused = false;
    }
    recorderId() {
        if (!this.handle)
            throw new Error('Recorder is not prepared');
        return this.handle.id;
    }
    getAvailableInputs() {
        return native.getAvailableInputs(this.recorderId());
    }
    async getCurrentInput() {
        return native.getCurrentInput(this.recorderId());
    }
    setInput(uid) {
        const id = this.recorderId();
        if (!native.getAvailableInputs(id).some((input) => input.uid === uid))
            throw new Error('Unknown recording input');
        const task = this.commands.then(() => native.setInput(id, uid));
        this.commands = task.catch((e) => this.report(e));
        return task;
    }
    report(error) {
        this.emit('recordingStatusUpdate', {
            id: this.id,
            isFinished: !error,
            hasError: !!error,
            error: error ? String(error) : null,
            url: this.uri,
        });
    }
    run(command) {
        const recording = this.handle;
        if (!recording)
            throw new Error('Recorder is not prepared');
        const task = this.commands.then(async () => {
            if (this.handle !== recording)
                return;
            await native.recordingCommand(recording.id, command);
            if (command === 'start' || command === 'resume') {
                this.started = Date.now();
                this.paused = false;
            }
            else {
                if (this.started)
                    this.elapsed += Date.now() - this.started;
                this.started = 0;
                this.paused = command === 'pause';
            }
        });
        this.commands = task.catch((error) => this.report(error));
        return task;
    }
    record(options = {}) {
        this.recorderId();
        if (options.forDuration != null &&
            (!Number.isFinite(options.forDuration) || options.forDuration <= 0))
            throw new RangeError('Expected a positive duration');
        if (options.atTime != null && (!Number.isFinite(options.atTime) || options.atTime < 0))
            throw new RangeError('Expected a non-negative recording time');
        clearTimeout(this.timer);
        const start = () => {
            void this.run(this.paused ? 'resume' : 'start');
            if (options.forDuration != null)
                this.timer = setTimeout(() => {
                    void this.stop().catch(() => { });
                }, options.forDuration * 1000);
        };
        if (options.atTime)
            this.timer = setTimeout(start, options.atTime * 1000);
        else
            start();
    }
    pause() {
        clearTimeout(this.timer);
        void this.run('pause');
    }
    async stop() {
        clearTimeout(this.timer);
        await this.run('stop');
        this.token?.release();
        this.handle = undefined;
        this.token = undefined;
        this.report();
    }
    recordForDuration(seconds) {
        this.record({ forDuration: seconds });
    }
    startRecordingAtTime(seconds) {
        this.record({ atTime: seconds });
    }
    release() {
        this.generation++;
        clearTimeout(this.timer);
        this.token?.release();
        this.handle = undefined;
        this.started = 0;
        super.release();
    }
}
class Stream extends SharedObject {
    options;
    id = uuid.v4();
    isStreaming = false;
    version = 0;
    handle;
    sub;
    constructor(options) {
        super();
        this.options = options;
    }
    get sampleRate() {
        return this.options.sampleRate;
    }
    get channels() {
        return this.options.channels;
    }
    async start() {
        if (this.isStreaming)
            return;
        const version = ++this.version;
        const sub = DeviceEventEmitter.addListener('expo:audioBuffer:' + this.id, ({ bytes, timestamp }) => {
            this.emit('audioStreamBuffer', {
                data: Uint8Array.from(bytes).buffer,
                timestamp,
                channels: this.channels,
                sampleRate: this.sampleRate,
            });
        });
        try {
            const handle = new Token(await native.startStream(this.options, this.id));
            if (version !== this.version) {
                sub.remove();
                handle.release();
                return;
            }
            this.sub = sub;
            this.handle = handle;
            this.isStreaming = true;
            this.emit('audioStreamStatus', { isStreaming: true });
        }
        catch (error) {
            sub.remove();
            throw error;
        }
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
    release() {
        this.stop();
        super.release();
    }
}
class Playlist extends SharedObject {
    loop;
    id = uuid.v4();
    player;
    destroyed = false;
    currentIndex = 0;
    items;
    constructor(items = [], interval = 500, loop = 'none') {
        super();
        this.loop = loop;
        this.items = items.slice();
        this.player = new Player(this.items[0] ?? null, interval);
        this.player.addListener('playbackStatusUpdate', () => this.emit('playlistStatusUpdate', this.currentStatus));
        this.player.addListener('playToEnd', () => {
            if (this.destroyed)
                return;
            if (this.loop === 'single')
                this.player.replay();
            else if (this.currentIndex + 1 < this.items.length || this.loop === 'all') {
                this.next();
                this.play();
            }
        });
    }
    ensureActive() {
        if (this.destroyed)
            throw new Error('AudioPlaylist has been released');
    }
    get sources() {
        return this.items.map((item) => ({
            uri: item?.uri,
            name: item?.name,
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
    set volume(v) {
        this.ensureActive();
        this.player.volume = v;
    }
    get muted() {
        return this.player.muted;
    }
    set muted(v) {
        this.ensureActive();
        this.player.muted = v;
    }
    get playbackRate() {
        return this.player.playbackRate;
    }
    set playbackRate(v) {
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
    seekTo(value) {
        this.ensureActive();
        return this.player.seekTo(value);
    }
    skipTo(index) {
        this.ensureActive();
        if (!Number.isInteger(index) || index < 0 || index >= this.items.length)
            throw new RangeError('Invalid playlist index');
        const previousIndex = this.currentIndex;
        this.currentIndex = index;
        this.player.replace(this.items[index]);
        this.emit('trackChanged', { previousIndex, currentIndex: index });
    }
    next() {
        this.ensureActive();
        if (!this.trackCount)
            return;
        if (this.currentIndex + 1 < this.trackCount) {
            this.skipTo(this.currentIndex + 1);
        }
        else if (this.loop === 'all') {
            this.skipTo(0);
        }
    }
    previous() {
        this.ensureActive();
        if (!this.trackCount)
            return;
        if (this.currentIndex > 0) {
            this.skipTo(this.currentIndex - 1);
        }
        else if (this.loop === 'all') {
            this.skipTo(this.trackCount - 1);
        }
    }
    add(source) {
        this.insert(source, this.trackCount);
    }
    insert(source, index) {
        this.ensureActive();
        if (!Number.isInteger(index) || index < 0 || index > this.trackCount)
            throw new RangeError('Invalid playlist index');
        const resolved = (resolveSource(source) ?? null);
        this.items.splice(index, 0, resolved);
        if (this.trackCount === 1)
            this.skipTo(0);
        else if (index <= this.currentIndex)
            this.currentIndex++;
    }
    remove(index) {
        this.ensureActive();
        if (!Number.isInteger(index) || index < 0 || index >= this.trackCount)
            throw new RangeError('Invalid playlist index');
        this.items.splice(index, 1);
        if (!this.trackCount)
            this.clear();
        else if (index === this.currentIndex)
            this.skipTo(Math.min(index, this.trackCount - 1));
        else if (index < this.currentIndex)
            this.currentIndex--;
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
    release() {
        if (this.destroyed)
            return;
        this.destroyed = true;
        this.player.release();
        super.release();
    }
}
const preloaded = new Map();
export default {
    AudioPlayer: Player,
    AudioRecorder: Recorder,
    AudioPlaylist: Playlist,
    AudioStream: Stream,
    getRecordingPermissionsAsync: native.getRecordingPermissionsAsync,
    requestRecordingPermissionsAsync: native.requestRecordingPermissionsAsync,
    requestNotificationPermissionsAsync: native.requestNotificationPermissionsAsync,
    async setIsAudioActiveAsync(value) {
        active = value;
        if (!active)
            for (const player of players)
                player.pause();
    },
    async setAudioModeAsync(next) {
        mode = { ...mode, ...next };
        if (next.shouldPlayInBackground !== undefined)
            for (const player of players)
                player.staysActiveInBackground = next.shouldPlayInBackground;
    },
    async preload(source) {
        if (source?.uri && !preloaded.has(source.uri))
            preloaded.set(source.uri, new Player(source));
    },
    async getPreloadedSources() {
        return [...preloaded.keys()];
    },
    async clearPreloadedSource(source) {
        if (source?.uri) {
            preloaded.get(source.uri)?.release();
            preloaded.delete(source.uri);
        }
    },
    async clearAllPreloadedSources() {
        for (const player of preloaded.values())
            player.release();
        preloaded.clear();
    },
};
//# sourceMappingURL=AudioModule.harmony.js.map