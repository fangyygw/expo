import { SharedRef, requireNativeModule, UnavailabilityError } from 'expo-modules-core';
import { Image as RNImage } from 'react-native';
import type { ImageSource, ImageLoadOptions, ImageRef } from './Image.types';

type Handle = { id: number; width: number; height: number };
type Source = { id: number } | ImageSource;
const native = requireNativeModule<{
  loadAsync(source: Source, options: ImageLoadOptions): Promise<Handle>;
  getCachePathAsync(key: string): Promise<string | null>;
  writeToCacheAsync(source: Source, key: string): Promise<string>;
  clearDiskCache(): Promise<boolean>;
  exportImage(id: number): Promise<string>;
}>('ExpoImage');
const Base = SharedRef as unknown as new (id: number) => InstanceType<typeof SharedRef>;
class ImageHandle extends Base {
  nativeRefType = 'image';
  width: number;
  height: number;
  scale = 1;
  mediaType = 'image';
  constructor(handle: Handle) {
    super(handle.id);
    this.width = handle.width;
    this.height = handle.height;
  }
}

function idOf(ref: object) {
  const id = (ref as { __expo_shared_object_id__?: number }).__expo_shared_object_id__;
  if (!id) throw new Error('Released or invalid native image');
  return id;
}
export async function displayUri(ref: object) {
  return native.exportImage(idOf(ref));
}

async function loadAsync(source: ImageSource, options: ImageLoadOptions = {}) {
  return new ImageHandle(await native.loadAsync(source, options));
}
export default {
  Image: ImageHandle,
  loadAsync,
  async prefetch(urls: string[], policy: string = 'memory-disk', headers?: Record<string, string>) {
    try {
      const loaded = await Promise.all(
        urls.map(async (uri) => {
          if (policy === 'memory' && !headers) return RNImage.prefetch(uri);
          await native.writeToCacheAsync({ uri, headers }, uri);
          return true;
        })
      );
      return loaded.every(Boolean);
    } catch {
      return false;
    }
  },
  clearDiskCache: native.clearDiskCache,
  async clearMemoryCache() {
    return false;
  },
  getCachePathAsync: native.getCachePathAsync,
  async writeToCacheAsync(input: string | ImageRef, key: string) {
    await native.writeToCacheAsync(
      typeof input === 'string' ? { uri: input } : { id: idOf(input) },
      key
    );
  },
  async readFromCacheAsync(key: string) {
    const path = await native.getCachePathAsync(key);
    return path ? loadAsync({ uri: 'file://' + path }) : null;
  },
  configureCache() {
    throw new UnavailabilityError('Image', 'configureCache');
  },
};
