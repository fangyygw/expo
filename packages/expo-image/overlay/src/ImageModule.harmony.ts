import { SharedRef, requireNativeModule } from 'expo-modules-core';
import { encodeBlurhash } from './utils/blurhash/encode';
import decodeBlurhash from './utils/blurhash/decode';
import { ImageMemoryCache } from './utils/harmonyCache';
import {
  rgbaToThumbHash,
  rgbaToDataURL,
  thumbHashStringToDataURL,
} from './utils/thumbhash/thumbhash';
import type { ImageSource, ImageLoadOptions, ImageRef, ImageCacheConfig } from './Image.types';

type Handle = {
  id: number;
  width: number;
  height: number;
  mediaType?: string | null;
  isAnimated?: boolean;
};
type NativeLoadOptions = {
  maxWidth?: number;
  maxHeight?: number;
  tintColor?: number;
};
type Source = { id: number } | ImageSource;
const native = requireNativeModule<{
  setDiskLimit(bytes: number): void;
  hashPixels(source: Source): Promise<{ width: number; height: number; rgba: string }>;
  loadAsync(source: Source, options?: NativeLoadOptions): Promise<Handle>;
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
  mediaType: string | null;
  isAnimated: boolean;
  constructor(handle: Handle) {
    super(handle.id);
    this.width = handle.width;
    this.height = handle.height;
    this.mediaType = handle.mediaType ?? null;
    this.isAnimated = handle.isAnimated ?? false;
  }
}

export function inferMediaType(uri?: string): string | null {
  if (!uri) return null;
  const dataMatch = /^data:(image\/[^;,]+)/i.exec(uri);
  if (dataMatch?.[1]) return dataMatch[1].toLowerCase();
  if (uri.startsWith('blurhash:/') || uri.startsWith('thumbhash:/')) return 'image/png';
  const clean = uri.split(/[?#]/, 1)[0] ?? '';
  const extMatch = /\.([a-z0-9]+)$/i.exec(clean);
  switch (extMatch?.[1]?.toLowerCase()) {
    case 'png':
      return 'image/png';
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'gif':
      return 'image/gif';
    case 'webp':
      return 'image/webp';
    case 'bmp':
      return 'image/bmp';
    case 'heic':
    case 'heif':
      return 'image/heic';
    case 'avif':
      return 'image/avif';
    case 'svg':
      return 'image/svg+xml';
    default:
      return null;
  }
}

function idOf(ref: object) {
  const id = (ref as { __expo_shared_object_id__?: number }).__expo_shared_object_id__;
  if (!id) throw new Error('Released or invalid native image');
  return id;
}
export async function displayUri(ref: object | number) {
  return native.exportImage(typeof ref === 'number' ? ref : idOf(ref));
}

const memory = new ImageMemoryCache();
let generation = 0;

export function hashUri(source: ImageSource) {
  const uri = source.uri;
  if (!uri) return;
  if (uri.startsWith('thumbhash:/')) {
    const hash = decodeURIComponent(uri.slice('thumbhash:/'.length)).replace(/\\/g, '/');
    if (atob(hash).length < 5) throw new Error('Invalid ThumbHash');
    return thumbHashStringToDataURL(hash);
  }
  if (!uri.startsWith('blurhash:/')) return;
  const dimension = (n?: number | null) => Math.max(1, Math.min(64, Math.round(n || 16)));
  const width = dimension(source.width),
    height = dimension(source.height);
  const data = decodeBlurhash(decodeURIComponent(uri.slice('blurhash:/'.length)), width, height);
  return rgbaToDataURL(width, height, new Uint8Array(data.buffer));
}

async function loadAsync(source: ImageSource, options: ImageLoadOptions = {}) {
  if (source?.uri?.startsWith('sf:/')) {
    throw new Error('SF Symbols are only supported on iOS');
  }
  const decoded = hashUri(source);
  const nativeOptions: NativeLoadOptions = {};
  if (typeof options.maxWidth === 'number') nativeOptions.maxWidth = options.maxWidth;
  if (typeof options.maxHeight === 'number') nativeOptions.maxHeight = options.maxHeight;
  if (typeof options.tintColor === 'number') nativeOptions.tintColor = options.tintColor;
  return new ImageHandle(await native.loadAsync(decoded ? { uri: decoded } : source, nativeOptions));
}

function toSource(input: string | ImageRef): Source {
  return typeof input === 'string' ? { uri: input } : { id: idOf(input) };
}

async function pixels(input: string | ImageRef) {
  const { width, height, rgba } = await native.hashPixels(toSource(input));
  const binary = atob(rgba);
  const data = new Uint8Array(binary.length);
  for (let i = 0; i < data.length; i++) data[i] = binary.charCodeAt(i);
  return { width, height, data };
}

export async function resolveCachedImage(source: ImageSource, policy: string) {
  const key = source.cacheKey || source.uri;
  if (!key || policy === 'none' || (source.headers && !source.cacheKey)) return;
  if (policy !== 'disk') {
    const uri = memory.get(key);
    if (uri) return { uri, cacheType: 'memory' as const };
  }
  if (policy !== 'memory') {
    const path = await native.getCachePathAsync(key);
    if (path) return { uri: 'file://' + path, cacheType: 'disk' as const };
  }
  return undefined;
}

export async function cacheImage(source: ImageSource, policy: string) {
  const key = source.cacheKey || source.uri;
  if (!key || policy === 'none') return;
  const current = generation;
  if (policy !== 'memory') await native.writeToCacheAsync(source, key);
  if (policy === 'memory' || policy === 'memory-disk') {
    const path = policy === 'memory-disk' ? await native.getCachePathAsync(key) : null;
    const handle = await native.loadAsync(path ? { uri: 'file://' + path } : source, {});
    const image = new ImageHandle(handle);
    try {
      const uri = await native.exportImage(handle.id);
      if (current === generation) memory.put(key, uri, handle.width, handle.height);
    } finally {
      image.release();
    }
  }
}

export default {
  Image: ImageHandle,
  loadAsync,
  async prefetch(urls: string[], policy: string = 'memory-disk', headers?: Record<string, string>) {
    if (urls.length === 0) return true;
    try {
      await Promise.all(urls.map((uri) => cacheImage({ uri, headers }, policy)));
      return true;
    } catch {
      return false;
    }
  },
  clearDiskCache: native.clearDiskCache,
  async clearMemoryCache() {
    generation++;
    memory.clear();
    return true;
  },
  getCachePathAsync: native.getCachePathAsync,
  async writeToCacheAsync(input: string | ImageRef, key: string) {
    await native.writeToCacheAsync(toSource(input), key);
    memory.delete(key);
  },
  async readFromCacheAsync(key: string) {
    const cached = await resolveCachedImage({ cacheKey: key }, 'memory-disk');
    return cached ? loadAsync({ uri: cached.uri }) : null;
  },
  configureCache(config: ImageCacheConfig) {
    for (const value of [config.maxDiskSize, config.maxMemoryCount, config.maxMemoryCost]) {
      if (value !== undefined && (!Number.isSafeInteger(value) || value < 0))
        throw new RangeError('Cache limits must be non-negative integers');
    }
    if (config.maxDiskSize !== undefined) native.setDiskLimit(config.maxDiskSize);
    memory.configure(config);
  },
  async generateBlurhashAsync(
    input: string | ImageRef,
    components: [number, number] | { width: number; height: number } = [4, 3]
  ) {
    const [x, y] = Array.isArray(components) ? components : [components.width, components.height];
    const { data, width, height } = await pixels(input);
    return encodeBlurhash(data, width, height, x, y);
  },
  async generateThumbhashAsync(input: string | ImageRef) {
    const { data, width, height } = await pixels(input);
    return btoa(String.fromCharCode(...rgbaToThumbHash(width, height, data)));
  },
};
