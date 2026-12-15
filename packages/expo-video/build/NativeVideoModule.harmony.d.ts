import { SharedRef } from 'expo-modules-core';
import { HarmonyPlayer, type PlayerSource } from 'expo-modules-core/src/HarmonyPlayer';
import type { VideoThumbnailOptions } from './VideoPlayer.types';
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
    constructor(source: PlayerSource);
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