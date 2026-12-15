import { SharedRef, requireNativeModule, requireOptionalNativeModule } from 'expo-modules-core';
import { HarmonyPlayer, type PlayerSource } from 'expo-modules-core/src/HarmonyPlayer';
import type { VideoThumbnailOptions } from './VideoPlayer.types';

interface Frame {
  id: number;
  width: number;
  height: number;
}
const api = requireNativeModule<{
  thumbnail(uri: string, ms: number, options: VideoThumbnailOptions): Promise<Frame>;
  isPictureInPictureSupported(): boolean;
  getCurrentVideoCacheSize(): number;
  clearVideoCacheAsync(): Promise<void>;
  setVideoCacheSizeAsync(bytes: number): Promise<void>;
}>('ExpoVideo');
const Ref = SharedRef as unknown as new (id: number) => InstanceType<typeof SharedRef>;
class VideoThumbnail extends Ref {
  nativeRefType = 'image';
  width: number;
  height: number;
  requestedTime: number;
  actualTime: number;
  constructor(frame: Frame, time: number) {
    super(frame.id);
    this.width = frame.width;
    this.height = frame.height;
    this.requestedTime = time;
    this.actualTime = time;
  }
}
const awake = requireOptionalNativeModule<{
  activate(tag: string): Promise<void>;
  deactivate(tag: string): Promise<void>;
}>('ExpoKeepAwake');
class VideoPlayer extends HarmonyPlayer {
  private keepAwake = true;
  private active = false;
  constructor(source: PlayerSource) {
    super('ExpoVideo', source);
    this.addListener('playingChange', () => this.syncAwake());
  }
  private syncAwake() {
    const next = this.keepAwake && this.playing;
    if (this.active === next || !awake) return;
    this.active = next;
    const tag = 'ExpoVideo:' + this.id;
    const action = next ? awake.activate(tag) : awake.deactivate(tag);
    action.catch((error: Error) => console.warn(error.message));
  }
  get keepScreenOnWhilePlaying() {
    return this.keepAwake;
  }
  set keepScreenOnWhilePlaying(value: boolean) {
    this.keepAwake = value;
    this.syncAwake();
  }
  override release() {
    this.keepScreenOnWhilePlaying = false;
    super.release();
  }
  async generateThumbnailsAsync(times: number | number[], options?: VideoThumbnailOptions) {
    for (const size of [options?.maxWidth, options?.maxHeight]) {
      if (size != null && (!Number.isSafeInteger(size) || size < 1))
        throw new RangeError('Thumbnail dimensions must be positive integers');
    }
    const uri = this.source?.uri;
    if (!uri) throw new Error('Missing source');
    const frames: VideoThumbnail[] = [];
    try {
      for (const time of Array.isArray(times) ? times : [times]) {
        if (!Number.isFinite(time) || time < 0)
          throw new RangeError('Thumbnail time must be a non-negative number');
        frames.push(
          new VideoThumbnail(await api.thumbnail(uri, Math.round(time * 1000), options ?? {}), time)
        );
      }
    } catch (error) {
      for (const frame of frames) frame.release();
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
  async setVideoCacheSizeAsync(sizeBytes: number) {
    if (!Number.isSafeInteger(sizeBytes) || sizeBytes < 0)
      throw new RangeError('Cache size must be an integer number of bytes');
    await api.setVideoCacheSizeAsync(sizeBytes);
  },
};
