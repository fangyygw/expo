import { util } from '@kit.ArkTS';
import { fileIo as fs, fileUri } from '@kit.CoreFileKit';
import { image } from '@kit.ImageKit';
import { http } from '@kit.NetworkKit';
import { ExpoError, ExpoModuleContext, rawAssetPath, SharedRef } from '@expo-rnoh/expo-modules-core';

export class ExpoImageRef extends SharedRef<image.PixelMap> {
  public readonly width: number;
  public readonly height: number;
  public readonly scale: number = 1;
  public readonly mediaType: string | null;
  public readonly isAnimated: boolean;

  constructor(
    map: image.PixelMap,
    size: image.Size,
    moduleName: string,
    className: string,
    mediaType: string | null = null,
    isAnimated: boolean = false
  ) {
    super(map);
    this.nativeRefType = 'image';
    this.__expo_module_name__ = moduleName;
    this.__expo_class_name__ = className;
    this.width = size.width;
    this.height = size.height;
    this.mediaType = mediaType;
    this.isAnimated = isAnimated;
  }

  public override getAdditionalMemoryPressure(): number {
    return this.width * this.height * 4;
  }

  public override deallocate(): void {
    this.ref.release().catch((err: Error) => console.warn(err.message));
  }
}

export function resolvePixelMap(context: ExpoModuleContext, source: Object): image.PixelMap {
  if (source instanceof ExpoImageRef) {
    return source.ref;
  }
  if (typeof source === 'number') {
    const id = source as number;
    const shared = context.sharedObjects.getOrNull(id);
    if (shared instanceof ExpoImageRef) {
      return shared.ref;
    }
    return context.resources.get(id, 'image') as image.PixelMap;
  }
  throw new ExpoError('ERR_INVALID_SHARED_OBJECT', 'Expected ExpoImageRef or numeric image id');
}

export class ImageHandle {
  public id: number;
  public width: number;
  public height: number;
  constructor(context: ExpoModuleContext, map: image.PixelMap, size: image.Size) {
    this.width = size.width;
    this.height = size.height;
    this.id = context.resources.retain('image', map, () => {
      map.release().catch((err: Error) => console.warn(err.message));
    });
  }
}

export interface ImageInput {
  id?: number;
  uri?: string;
  headers?: Record<string, string>;
}

export class SavedImage {
  public uri: string;
  public width: number;
  public height: number;
  public base64?: string;
  constructor(path: string, size: image.Size) {
    this.uri = fileUri.getUriFromPath(path);
    this.width = size.width;
    this.height = size.height;
  }
}

export interface SaveOptions {
  compress?: number;
  format?: string;
  base64?: boolean;
}

function isHttpUri(uri: string): boolean {
  const lower = uri.toLowerCase();
  return lower.startsWith('http://') || lower.startsWith('https://');
}

function normalizeFileTarget(uri: string): string {
  if (uri.startsWith('file:///')) {
    try {
      return decodeURIComponent(uri.substring(7));
    } catch (error) {
      return uri.substring(7);
    }
  }
  return uri;
}

function hasParentTraversal(uri: string): boolean {
  const normalized = uri.replaceAll('\\', '/');
  return normalized.split('/').includes('..');
}

async function writeAll(fd: number, bytes: ArrayBuffer): Promise<void> {
  const total = bytes.byteLength;
  if (total === 0) {
    throw new ExpoError('ERR_IMAGE_WRITE', 'Empty encoded image');
  }
  let offset = 0;
  while (offset < total) {
    const chunk = offset === 0 ? bytes : bytes.slice(offset);
    const written = await fs.write(fd, chunk);
    if (written <= 0) {
      throw new ExpoError('ERR_IMAGE_WRITE', 'Partial image write');
    }
    offset += written;
  }
}

export class ImageLoader {
  public static async load(context: ExpoModuleContext, input: ImageInput): Promise<image.PixelMap> {
    if (input instanceof ExpoImageRef) {
      return input.ref.clone();
    }
    if (input.id !== undefined) {
      return resolvePixelMap(context, input.id).clone();
    }
    const uri = input.uri ?? '';
    if (!uri) {
      throw new ExpoError('ERR_IMAGE_SOURCE', 'Image URI is required');
    }
    let source: image.ImageSource | undefined;
    if (isHttpUri(uri)) {
      const request = http.createHttp();
      try {
        const result = await request.request(uri, {
          header: input.headers,
          expectDataType: http.HttpDataType.ARRAY_BUFFER
        });
        if (result.responseCode < 200 || result.responseCode >= 300) {
          throw new ExpoError('ERR_IMAGE_LOAD', 'HTTP status ' + String(result.responseCode));
        }
        const payload = result.result as ArrayBuffer;
        if (!(payload instanceof ArrayBuffer) || payload.byteLength === 0) {
          throw new ExpoError('ERR_IMAGE_LOAD', 'Empty HTTP image response');
        }
        source = image.createImageSource(payload);
      } finally {
        request.destroy();
      }
    } else if (uri.startsWith('data:')) {
      const marker = uri.indexOf(';base64,');
      if (marker < 0) {
        throw new ExpoError('ERR_IMAGE_SOURCE', 'Expected base64 image data');
      }
      const encoded = uri.substring(marker + 8);
      if (!encoded) {
        throw new ExpoError('ERR_IMAGE_SOURCE', 'Empty base64 image data');
      }
      const bytes = await new util.Base64Helper().decode(encoded);
      source = image.createImageSource(bytes.slice().buffer as ArrayBuffer);
    } else if (uri.startsWith('resource://RAWFILE/') || uri.startsWith('asset://') || uri.startsWith('rawfile://')) {
      const path = rawAssetPath(uri);
      const bytes = await context.ability.resourceManager.getRawFileContent(path);
      source = image.createImageSource(bytes.slice().buffer as ArrayBuffer);
    } else {
      const target = normalizeFileTarget(uri);
      const file = await fs.open(target, fs.OpenMode.READ_ONLY);
      try {
        source = image.createImageSource(file.fd);
        return await ImageLoader.decode(source);
      } finally {
        try {
          await fs.close(file);
        } catch (closeError) {
          console.warn((closeError as Error).message);
        }
      }
    }
    return ImageLoader.decode(source);
  }

  private static async decode(source: image.ImageSource | undefined): Promise<image.PixelMap> {
    if (!source) {
      throw new ExpoError('ERR_IMAGE_DECODE', 'Failed to create image source');
    }
    try {
      return await source.createPixelMap({ editable: true });
    } finally {
      try {
        await source.release();
      } catch (releaseError) {
        console.warn((releaseError as Error).message);
      }
    }
  }

  public static async save(context: ExpoModuleContext, map: image.PixelMap, options: SaveOptions): Promise<SavedImage> {
    const format = options?.format ?? 'jpeg';
    const quality = options?.compress ?? 1;
    if (!['jpeg', 'png', 'webp'].includes(format) || !Number.isFinite(quality) || quality < 0 || quality > 1) {
      throw new ExpoError('ERR_IMAGE_OPTIONS', 'Invalid output format or compression');
    }
    const packer = image.createImagePacker();
    try {
      const bytes = await packer.packToData(map, { format: 'image/' + format, quality: Math.round(quality * 100) });
      const path = context.ability.cacheDir + '/' + util.generateRandomUUID(true) + '.' + format;
      const output = new SavedImage(path, (await map.getImageInfo()).size);
      const mode = fs.OpenMode.CREATE | fs.OpenMode.WRITE_ONLY | fs.OpenMode.TRUNC;
      const file = await fs.open(path, mode);
      let wrote = false;
      try {
        await writeAll(file.fd, bytes);
        wrote = true;
      } finally {
        try {
          await fs.close(file);
        } catch (closeError) {
          console.warn((closeError as Error).message);
        }
        if (!wrote) {
          try {
            await fs.unlink(path);
          } catch (unlinkError) {
            // Ignore cleanup failure for incomplete file.
          }
        }
      }
      if (options?.base64) {
        output.base64 = await new util.Base64Helper().encodeToString(new Uint8Array(bytes));
      }
      return output;
    } finally {
      try {
        await packer.release();
      } catch (releaseError) {
        console.warn((releaseError as Error).message);
      }
    }
  }
}

export interface ImageLoaderResultListener {
  onSuccess(pixel: image.PixelMap): void;
  onFailure(error: Error): void;
}

export class ImageLoaderService {
  private context: ExpoModuleContext;
  constructor(context: ExpoModuleContext) {
    this.context = context;
  }

  private async decode(uri: string): Promise<image.PixelMap> {
    try {
      if (!uri || hasParentTraversal(uri) || uri.startsWith('content://')) {
        throw new Error('Invalid image URI');
      }
      const relative = !uri.includes(':') && !uri.startsWith('/');
      return await ImageLoader.load(this.context, { uri: relative ? 'rawfile://' + uri : uri });
    } catch (error) {
      throw new ExpoError('ERR_IMAGE_LOADER', (error as Error).message);
    }
  }

  public loadImageForDisplayFromURL(uri: string, listener?: ImageLoaderResultListener): Promise<image.PixelMap> {
    const result = this.decode(uri);
    if (listener) {
      result.then((pixel: image.PixelMap) => listener.onSuccess(pixel), (error: Error) => listener.onFailure(error));
    }
    return result;
  }

  public loadImageForManipulationFromURL(uri: string, listener?: ImageLoaderResultListener): Promise<image.PixelMap> {
    return this.loadImageForDisplayFromURL(uri, listener);
  }
}
