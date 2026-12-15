import { CodedError, requireNativeModule, SharedRef } from 'expo-modules-core';

import type {
  CameraPictureOptions,
  CameraViewRef,
  PhotoResult,
  SavePictureOptions,
} from './Camera.types';
import { attachMetadata } from './utils/pictureMetadata';

type ImageHandle = { id: number; width: number; height: number };
type Images = {
  renderAsync(source: { uri: string }, actions: object[]): Promise<ImageHandle>;
  saveAsync(
    id: number,
    options: { format: 'jpeg'; compress: number; base64: boolean }
  ): Promise<PhotoResult>;
};
type Storage = {
  cacheDirectory: string;
  delete(uri: string, directory: boolean): void;
  readRange(uri: string, start: number, length: number): number[];
  write(uri: string, data: string, format: 'base64', append: boolean): void;
};

const ImageReference = SharedRef as unknown as new (
  id: number
) => InstanceType<typeof SharedRef<'image'>> & { __expo_shared_object_id__?: number };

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

export class PictureRef extends ImageReference {
  override nativeRefType = 'image';
  readonly width: number;
  readonly height: number;
  private closed = false;
  private pending = 0;

  private constructor(handle: ImageHandle) {
    super(handle.id);
    this.width = handle.width;
    this.height = handle.height;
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
      const handle = await images.renderAsync({ uri: photo.uri }, []);
      return new PictureRef(handle);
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
      if (this.closed && !this.pending) super.release();
    }
  }

  override release() {
    if (this.closed) return;
    this.closed = true;
    if (!this.pending) super.release();
  }
}

export default PictureRef;
