import { SharedRef, requireNativeModule, requireOptionalNativeModule } from 'expo-modules-core';
import { HarmonyPlayer } from 'expo-modules-core/src/HarmonyPlayer';
const api = requireNativeModule('ExpoVideo');
const Ref = SharedRef;
class VideoThumbnail extends Ref {
    nativeRefType = 'image';
    width;
    height;
    requestedTime;
    actualTime;
    constructor(frame, time) {
        super(frame.id);
        this.width = frame.width;
        this.height = frame.height;
        this.requestedTime = time;
        this.actualTime = time;
    }
}
const awake = requireOptionalNativeModule('ExpoKeepAwake');
const VALID_MIXING_MODES = new Set([
    'mixWithOthers',
    'duckOthers',
    'auto',
    'doNotMix',
]);
const videoPlayers = new Set();
class VideoPlayer extends HarmonyPlayer {
    keepAwake = true;
    active = false;
    _audioMixingMode = 'auto';
    allowsExternalPlayback = false;
    isExternalPlaybackActive = false;
    targetOffsetFromLive = 0;
    bufferOptions = {};
    seekTolerance = { toleranceBefore: 0, toleranceAfter: 0 };
    scrubbingModeOptions = { scrubbingModeEnabled: false };
    constructor(source) {
        super('ExpoVideo', source);
        videoPlayers.add(this);
        this.addListener('playingChange', () => this.syncAwake());
    }
    get audioMixingMode() {
        return this._audioMixingMode;
    }
    set audioMixingMode(value) {
        if (!VALID_MIXING_MODES.has(value)) {
            throw new RangeError('Invalid audioMixingMode: ' + String(value));
        }
        this._audioMixingMode = value;
    }
    play() {
        if (this._audioMixingMode === 'doNotMix') {
            for (const other of videoPlayers) {
                if (other !== this && other.playing)
                    other.pause();
            }
        }
        super.play();
    }
    syncAwake() {
        const next = this.keepAwake && this.playing;
        if (this.active === next || !awake)
            return;
        this.active = next;
        const tag = 'ExpoVideo:' + this.id;
        const action = next ? awake.activate(tag) : awake.deactivate(tag);
        action.catch((error) => console.warn(error.message));
    }
    get keepScreenOnWhilePlaying() {
        return this.keepAwake;
    }
    set keepScreenOnWhilePlaying(value) {
        this.keepAwake = value;
        this.syncAwake();
    }
    release() {
        videoPlayers.delete(this);
        this.keepScreenOnWhilePlaying = false;
        super.release();
    }
    async generateThumbnailsAsync(times, options) {
        for (const size of [options?.maxWidth, options?.maxHeight]) {
            if (size != null && (!Number.isSafeInteger(size) || size < 1))
                throw new RangeError('Thumbnail dimensions must be positive integers');
        }
        const uri = this.source?.uri;
        if (!uri)
            throw new Error('Missing source');
        const frames = [];
        try {
            for (const time of Array.isArray(times) ? times : [times]) {
                if (!Number.isFinite(time) || time < 0)
                    throw new RangeError('Thumbnail time must be a non-negative number');
                frames.push(new VideoThumbnail(await api.thumbnail(uri, Math.round(time * 1000), options ?? {}), time));
            }
        }
        catch (error) {
            for (const frame of frames)
                frame.release();
            throw error;
        }
        return frames;
    }
}
export default {
    VideoPlayer,
    VideoThumbnail,
    isPictureInPictureSupported: () => api.isPictureInPictureSupported(),
    getCurrentVideoCacheSize: () => api.getCurrentVideoCacheSize(),
    clearVideoCacheAsync: () => api.clearVideoCacheAsync(),
    async setVideoCacheSizeAsync(sizeBytes) {
        if (!Number.isSafeInteger(sizeBytes) || sizeBytes < 0)
            throw new RangeError('Cache size must be an integer number of bytes');
        await api.setVideoCacheSizeAsync(sizeBytes);
    },
};
//# sourceMappingURL=NativeVideoModule.harmony.js.map