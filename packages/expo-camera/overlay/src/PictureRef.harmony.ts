import { CodedError, requireNativeModule } from 'expo-modules-core';

import type {
  CameraPictureOptions,
  CameraViewRef,
  PhotoResult,
  SavePictureOptions,
} from './Camera.types';
import { attachMetadata } from './utils/pictureMetadata';

type NativeImageRef = {
  readonly width: number;
  readonly height: number;
  readonly nativeRefType: string;
  readonly __expo_shared_object_id__?: number;
  release(): void;
};
type Images = {
  renderAsync(source: { uri: string }, actions: object[]): Promise<NativeImageRef>;
  saveAsync(
    id: number | NativeImageRef,
    options: { format: 'jpeg'; compress: number; base64: boolean }
  ): Promise<PhotoResult>;
};
type Storage = {
  cacheDirectory: string;
  delete(uri: string, directory: boolean): void;
  readRange(uri: string, start: number, length: number): number[];
  write(uri: string, data: string, format: 'base64', append: boolean): void;
};

let prototypeLinked = false;

function removeCapture(storage: Storage, uri: string) {
  // CameraSurface and ImageLoader both generate a fresh JPEG directly in cache.
  const root = storage.cacheDirectory.replace(/\/+$/, '') + '/';
  if (!uri.startsWith(root) || !/^[\w-]+\.jpe?g$/i.test(uri.slice(root.length))) return;
  try {
    storage.delete(uri, false);
  } catch {
    // The OS can purge cache independently while a reference is being decoded.
  }
}

export class PictureRef {
  declare readonly nativeRefType: 'image';
  declare readonly width: number;
  declare readonly height: number;
  declare readonly __expo_shared_object_id__?: number;
  private closed = false;
  private pending = 0;

  private constructor() {
    throw new CodedError('ERR_CAMERA_CAPTURE', 'Use PictureRef.capture() to create a PictureRef');
  }

  private static wrapNativeRef(ref: NativeImageRef): PictureRef {
    if (!prototypeLinked) {
      const nativeProto = Object.getPrototypeOf(ref);
      if (nativeProto && nativeProto !== Object.prototype) {
        Object.setPrototypeOf(PictureRef.prototype, nativeProto);
      }
      prototypeLinked = true;
    }
    const wrapped = Object.setPrototypeOf(ref, PictureRef.prototype) as PictureRef;
    wrapped.closed = false;
    wrapped.pending = 0;
    return wrapped;
  }

  /** @internal Only create a reference from a fresh native capture. */
  static async capture(
    camera: CameraViewRef | null,
    options: CameraPictureOptions
  ): Promise<PictureRef> {
    if (!camera) throw new CodedError('ERR_CAMERA_UNAVAILABLE', 'The camera is not mounted');
    const images = requireNativeModule<Images>('ExpoImageManipulator');
    const storage = requireNativeModule<Storage>('FileSystem');
    // A reference requires the completed capture. Fast mode hands ownership of
    // the intermediate file to an onPictureSaved callback instead.
    const { onPictureSaved, fastMode, id, ...capture } = options;
    const photo = await camera.takePicture({
      ...capture,
      base64: false,
      quality: options.quality ?? 1,
    });
    if (!photo?.uri) throw new CodedError('ERR_CAMERA_CAPTURE', 'The camera returned no image');
    try {
      const nativeRef = await images.renderAsync({ uri: photo.uri }, []);
      return PictureRef.wrapNativeRef(nativeRef);
    } finally {
      removeCapture(storage, photo.uri);
    }
  }

  async savePictureAsync(options: SavePictureOptions = {}): Promise<PhotoResult> {
    const id = this.__expo_shared_object_id__;
    if (this.closed || !id)
      throw new CodedError('ERR_CAMERA_PICTURE_RELEASED', 'PictureRef has been released');
    const quality = options.quality ?? 1;
    if (!Number.isFinite(quality) || quality < 0 || quality > 1)
      throw new RangeError('Picture quality must be between 0 and 1');
    const metadata =
      options.metadata && Object.keys(options.metadata).length ? options.metadata : undefined;
    const images = requireNativeModule<Images>('ExpoImageManipulator');
    this.pending++;
    try {
      const saved = await images.saveAsync(id, {
        format: 'jpeg',
        compress: quality,
        base64: Boolean(options.base64 || metadata),
      });
      if (metadata) {
        const storage = requireNativeModule<Storage>('FileSystem');
        try {
          const header = storage.readRange(saved.uri, 0, 24);
          saved.base64 = attachMetadata(header, saved.base64!, metadata);
          storage.write(saved.uri, saved.base64, 'base64', false);
        } catch (error) {
          removeCapture(storage, saved.uri);
          throw error;
        }
        if (!options.base64) delete saved.base64;
      }
      return saved;
    } finally {
      this.pending--;
      if (this.closed && !this.pending) {
        const baseRelease = Object.getPrototypeOf(PictureRef.prototype)?.release as
          | (() => void)
          | undefined;
        baseRelease?.call(this);
      }
    }
  }

  release() {
    if (this.closed) return;
    this.closed = true;
    if (!this.pending) {
      const baseRelease = Object.getPrototypeOf(PictureRef.prototype)?.release as
        | (() => void)
        | undefined;
      baseRelease?.call(this);
    }
  }
}

export default PictureRef;
