import { SharedRef } from 'expo-modules-core';
import { HarmonyPlayer, type PlayerSource } from 'expo-modules-core/src/HarmonyPlayer';
import type { AudioMixingMode, BufferOptions, ScrubbingModeOptions, SeekTolerance, VideoThumbnailOptions } from './VideoPlayer.types';
interface Frame {
    id: number;
    width: number;
    height: number;
}
declare const Ref: new (id: number) => InstanceType<typeof SharedRef>;
declare class VideoThumbnail extends Ref {
    nativeRefType: string;
    width: number;
    height: number;
    requestedTime: number;
    actualTime: number;
    constructor(frame: Frame, time: number);
}
declare class VideoPlayer extends HarmonyPlayer {
    private keepAwake;
    private active;
    private _audioMixingMode;
    allowsExternalPlayback: boolean;
    readonly isExternalPlaybackActive = false;
    targetOffsetFromLive: number;
    bufferOptions: BufferOptions;
    seekTolerance: SeekTolerance;
    scrubbingModeOptions: ScrubbingModeOptions;
    constructor(source: PlayerSource);
    get audioMixingMode(): AudioMixingMode;
    set audioMixingMode(value: AudioMixingMode);
    play(): void;
    private syncAwake;
    get keepScreenOnWhilePlaying(): boolean;
    set keepScreenOnWhilePlaying(value: boolean);
    release(): void;
    generateThumbnailsAsync(times: number | number[], options?: VideoThumbnailOptions): Promise<VideoThumbnail[]>;
}
declare const _default: {
    VideoPlayer: typeof VideoPlayer;
    VideoThumbnail: typeof VideoThumbnail;
    isPictureInPictureSupported: () => boolean;
    getCurrentVideoCacheSize: () => number;
    clearVideoCacheAsync: () => Promise<void>;
    setVideoCacheSizeAsync(sizeBytes: number): Promise<void>;
};
export default _default;
//# sourceMappingURL=NativeVideoModule.harmony.d.ts.map