import { SharedObject } from 'expo-modules-core';
import { HarmonyPlayer, type PlayerSource } from 'expo-modules-core/src/HarmonyPlayer';
import type { RecordingOptions, RecordingInput, RecordingStartOptions, AudioMode, AudioPlaylistLoopMode, AudioSource, AudioSourceInfo } from './Audio.types';
import type { AudioStreamEvents } from './AudioStream.types';
import type { RecordingEvents } from './AudioModule.types';
interface StreamOptions {
    sampleRate: number;
    channels: number;
    encoding: string;
}
declare class Player extends HarmonyPlayer {
    constructor(source: PlayerSource, interval?: number);
    setAudioSamplingEnabled(_enabled: boolean): void;
    play(): void;
    release(): void;
}
declare class Recorder extends SharedObject<RecordingEvents> {
    private options;
    id: string;
    uri: string | null;
    private handle?;
    private token?;
    private started;
    private elapsed;
    private paused;
    private commands;
    private timer?;
    private generation;
    constructor(options: Partial<RecordingOptions>);
    get isRecording(): boolean;
    get currentTime(): number;
    getStatus(): {
        canRecord: boolean;
        isRecording: boolean;
        durationMillis: number;
        mediaServicesDidReset: boolean;
        url: string | null;
    };
    prepareToRecordAsync(options?: Partial<RecordingOptions>): Promise<void>;
    private recorderId;
    getAvailableInputs(): RecordingInput[];
    getCurrentInput(): Promise<RecordingInput>;
    setInput(uid: string): Promise<void>;
    private report;
    private run;
    record(options?: RecordingStartOptions): void;
    pause(): void;
    stop(): Promise<void>;
    recordForDuration(seconds: number): void;
    startRecordingAtTime(seconds: number): void;
    release(): void;
}
declare class Stream extends SharedObject<AudioStreamEvents> {
    private options;
    readonly id: string;
    isStreaming: boolean;
    private version;
    private handle?;
    private sub?;
    constructor(options: StreamOptions);
    get sampleRate(): number;
    get channels(): number;
    start(): Promise<void>;
    stop(): void;
    release(): void;
}
declare class Playlist extends SharedObject<Record<string, (value: unknown) => void>> {
    loop: AudioPlaylistLoopMode;
    readonly id: string;
    private player;
    private destroyed;
    currentIndex: number;
    private items;
    constructor(items?: PlayerSource[], interval?: number, loop?: AudioPlaylistLoopMode);
    private ensureActive;
    get sources(): AudioSourceInfo[];
    get currentStatus(): {
        id: string;
        currentIndex: number;
        trackCount: number;
        loop: AudioPlaylistLoopMode;
        muted: boolean;
        currentTime: number;
        duration: number;
        playing: boolean;
        mute: boolean;
        playbackState: string;
        timeControlStatus: string;
        reasonForWaitingToPlay: string;
        isBuffering: boolean;
        isLoaded: boolean;
        playbackRate: number;
        shouldCorrectPitch: boolean;
        didJustFinish: boolean;
        isLive: boolean;
        currentOffsetFromLive: null;
        error: string | null;
    };
    get trackCount(): number;
    get playing(): boolean;
    get currentTime(): number;
    get duration(): number;
    get isLoaded(): boolean;
    get isBuffering(): boolean;
    get volume(): number;
    set volume(v: number);
    get muted(): boolean;
    set muted(v: boolean);
    get playbackRate(): number;
    set playbackRate(v: number);
    play(): void;
    pause(): void;
    seekTo(value: number): Promise<void>;
    skipTo(index: number): void;
    next(): void;
    previous(): void;
    add(source: AudioSource): void;
    insert(source: AudioSource, index: number): void;
    remove(index: number): void;
    clear(): void;
    destroy(): void;
    release(): void;
}
declare const _default: {
    AudioPlayer: typeof Player;
    AudioRecorder: typeof Recorder;
    AudioPlaylist: typeof Playlist;
    AudioStream: typeof Stream;
    getRecordingPermissionsAsync: () => Promise<unknown>;
    requestRecordingPermissionsAsync: () => Promise<unknown>;
    requestNotificationPermissionsAsync: () => Promise<unknown>;
    setIsAudioActiveAsync(value: boolean): Promise<void>;
    setAudioModeAsync(next: Partial<AudioMode>): Promise<void>;
    preload(source: PlayerSource): Promise<void>;
    getPreloadedSources(): Promise<string[]>;
    clearPreloadedSource(source: PlayerSource): Promise<void>;
    clearAllPreloadedSources(): Promise<void>;
};
export default _default;
//# sourceMappingURL=AudioModule.harmony.d.ts.map