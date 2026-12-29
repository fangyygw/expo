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
  private released: boolean = false;
  private activeOps: number = 0;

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

  public acquire(): image.PixelMap {
    if (this.released) {
      throw new ExpoError('ERR_SHARED_OBJECT_RELEASED', 'Image reference has been released');
    }
    this.activeOps++;
    return this.ref;
  }

  public finishOp(): void {
    if (this.activeOps > 0) {
      this.activeOps--;
    }
    if (this.released && this.activeOps === 0) {
      this.ref.release().catch((err: Error) => console.warn(err.message));
    }
  }

  public override getAdditionalMemoryPressure(): number {
    return this.width * this.height * 4;
  }

  public override deallocate(): void {
    if (this.released) {
      return;
    }
    this.released = true;
    if (this.activeOps === 0) {
      this.ref.release().catch((err: Error) => console.warn(err.message));
    }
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

function stripUriQueryAndHash(uri: string): string {
  const hashIdx = uri.indexOf('#');
  const noHash = hashIdx >= 0 ? uri.substring(0, hashIdx) : uri;
  const queryIdx = noHash.indexOf('?');
  return queryIdx >= 0 ? noHash.substring(0, queryIdx) : noHash;
}

function normalizeFileTarget(uri: string): string {
  const lower = uri.toLowerCase();
  if (lower.startsWith('file://localhost/')) {
    const stripped = stripUriQueryAndHash(uri.substring('file://localhost'.length));
    try {
      return decodeURIComponent(stripped);
    } catch (_error) {
      return stripped;
    }
  }
  if (lower.startsWith('file:///')) {
    const stripped = stripUriQueryAndHash(uri.substring(7));
    try {
      return decodeURIComponent(stripped);
    } catch (_error) {
      return stripped;
    }
  }
  if (lower.startsWith('file://')) {
    const cleaned = stripUriQueryAndHash(uri);
    const lowerClean = cleaned.toLowerCase();
    if (lowerClean.startsWith('file://media/') || lowerClean.startsWith('file://docs/')) {
      return cleaned;
    }
    try {
      return new fileUri.FileUri(cleaned).path;
    } catch (_error) {
      return cleaned;
    }
  }
  return stripUriQueryAndHash(uri);
}

function hasParentTraversal(uri: string): boolean {
  let candidate = uri;
  try {
    candidate = decodeURIComponent(uri);
  } catch (_error) {
    candidate = uri;
  }
  const normalized = candidate.replaceAll('\\', '/');
  return normalized.split('/').includes('..');
}

async function applyExifOrientation(map: image.PixelMap, orientation: string | undefined): Promise<void> {
  if (!orientation) {
    return;
  }
  const key = orientation.trim();
  if (key === '2' || key === 'Top-right') {
    await map.flip(true, false);
  } else if (key === '3' || key === 'Bottom-right') {
    await map.rotate(180);
  } else if (key === '4' || key === 'Bottom-left') {
    await map.flip(false, true);
  } else if (key === '5' || key === 'Left-top') {
    await map.flip(true, false);
    await map.rotate(270);
  } else if (key === '6' || key === 'Right-top') {
    await map.rotate(90);
  } else if (key === '7' || key === 'Right-bottom') {
    await map.flip(true, false);
    await map.rotate(90);
  } else if (key === '8' || key === 'Left-bottom') {
    await map.rotate(270);
  }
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
      const refMap = input.acquire();
      try {
        return await refMap.clone();
      } finally {
        input.finishOp();
      }
    }
    if (input.id !== undefined) {
      const shared = context.sharedObjects.getOrNull(input.id);
      if (shared instanceof ExpoImageRef) {
        const refMap = shared.acquire();
        try {
          return await refMap.clone();
        } finally {
          shared.finishOp();
        }
      }
      return await resolvePixelMap(context, input.id).clone();
    }
    const uri = input.uri ?? '';
    if (!uri) {
      throw new ExpoError('ERR_IMAGE_SOURCE', 'Image URI is required');
    }
    const lowerUri = uri.toLowerCase();
    let source: image.ImageSource | undefined;
    if (isHttpUri(uri)) {
      const request = http.createHttp();
      try {
        const result = await request.request(uri, {
          header: input.headers,
          expectDataType: http.HttpDataType.ARRAY_BUFFER,
          maxLimit: 50 * 1024 * 1024,
        });
        if (result.responseCode < 200 || result.responseCode >= 300) {
          throw new ExpoError('ERR_IMAGE_LOAD', 'HTTP status ' + String(result.responseCode));
        }
        const payload = result.result as ArrayBuffer;
        if (!(payload instanceof ArrayBuffer) || payload.byteLength === 0) {
          throw new ExpoError('ERR_IMAGE_LOAD', 'Empty HTTP image response');
        }
        source = image.createImageSource(payload);
      } catch (error) {
        if (error instanceof ExpoError) {
          throw error;
        }
        throw new ExpoError('ERR_IMAGE_LOAD', (error as Error).message || 'Failed to load remote image');
      } finally {
        request.destroy();
      }
    } else if (lowerUri.startsWith('data:')) {
      const marker = lowerUri.indexOf(';base64,');
      if (marker < 0) {
        throw new ExpoError('ERR_IMAGE_SOURCE', 'Expected base64 image data');
      }
      const rawEncoded = uri.substring(marker + 8).replace(new RegExp('\\s+', 'g'), '');
      if (!rawEncoded) {
        throw new ExpoError('ERR_IMAGE_SOURCE', 'Empty base64 image data');
      }
      const bytes = await new util.Base64Helper().decode(rawEncoded);
      source = image.createImageSource(bytes.slice().buffer as ArrayBuffer);
    } else if (
      lowerUri.startsWith('resource://rawfile/') ||
      lowerUri.startsWith('asset://') ||
      lowerUri.startsWith('rawfile://')
    ) {
      const path = rawAssetPath(uri);
      const bytes = await context.ability.resourceManager.getRawFileContent(path);
      source = image.createImageSource(bytes.slice().buffer as ArrayBuffer);
    } else if (lowerUri.includes('://') && !lowerUri.startsWith('file://')) {
      throw new ExpoError('ERR_IMAGE_SOURCE', 'Unsupported image URI scheme');
    } else {
      const target = normalizeFileTarget(uri);
      const file = await fs.open(target, fs.OpenMode.READ_ONLY);
      try {
        const stat = await fs.stat(file.fd);
        if (!stat.isFile()) {
          throw new ExpoError('ERR_IMAGE_SOURCE', 'Image URI is not a regular file');
        }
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
    let orientation: string | undefined = undefined;
    try {
      orientation = await source.getImageProperty(image.PropertyKey.ORIENTATION);
    } catch (_exifErr) {
      // Ignore missing or unreadable EXIF orientation.
    }
    let map: image.PixelMap;
    try {
      map = await source.createPixelMap({ editable: true });
    } finally {
      try {
        await source.release();
      } catch (releaseError) {
        console.warn((releaseError as Error).message);
      }
    }
    try {
      await applyExifOrientation(map, orientation);
      return map;
    } catch (orientErr) {
      try {
        await map.release();
      } catch (_releaseErr) {
        // Ignore cleanup failure.
      }
      throw orientErr as Error;
    }
  }

  public static async save(context: ExpoModuleContext, map: image.PixelMap, options: SaveOptions): Promise<SavedImage> {
    const rawFormat = (options?.format ?? 'jpeg').trim().toLowerCase();
    const format = rawFormat === 'jpg' ? 'jpeg' : rawFormat;
    const quality = options?.compress ?? 1;
    if (!['jpeg', 'png', 'webp'].includes(format) || !Number.isFinite(quality) || quality < 0 || quality > 1) {
      throw new ExpoError('ERR_IMAGE_OPTIONS', 'Invalid output format or compression');
    }
    const size = (await map.getImageInfo()).size;
    const bufferSize = Math.max(25 * 1024 * 1024, size.width * size.height * 4 + 1024 * 1024);
    const packer = image.createImagePacker();
    try {
      const packOptions: image.PackingOption = {
        format: 'image/' + format,
        quality: Math.round(quality * 100),
        bufferSize: bufferSize,
      };
      const bytes = await packer.packToData(map, packOptions);
      const path = context.ability.cacheDir + '/' + util.generateRandomUUID(true) + '.' + format;
      const output = new SavedImage(path, size);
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
      if (!uri || hasParentTraversal(uri) || uri.toLowerCase().startsWith('content://')) {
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
      result.then(
        (pixel: image.PixelMap) => {
          try {
            listener.onSuccess(pixel);
          } catch (cbErr) {
            console.warn((cbErr as Error).message);
          }
        },
        (error: Error) => {
          try {
            listener.onFailure(error);
          } catch (cbErr) {
            console.warn((cbErr as Error).message);
          }
        }
      );
    }
    return result;
  }

  public loadImageForManipulationFromURL(uri: string, listener?: ImageLoaderResultListener): Promise<image.PixelMap> {
    return this.loadImageForDisplayFromURL(uri, listener);
  }
}
