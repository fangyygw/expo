import { util } from '@kit.ArkTS';
import { fileIo as fs, fileUri } from '@kit.CoreFileKit';
import { image } from '@kit.ImageKit';
import { http } from '@kit.NetworkKit';
import { ExpoError, ExpoModuleContext, rawAssetPath } from '@expo-rnoh/expo-modules-core';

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

export class ImageLoader {
  public static async load(context: ExpoModuleContext, input: ImageInput): Promise<image.PixelMap> {
    if (input.id !== undefined) {
      return (context.resources.get(input.id, 'image') as image.PixelMap).clone();
    }
    const uri = input.uri ?? '';
    if (!uri) {
      throw new ExpoError('ERR_IMAGE_SOURCE', 'Image URI is required');
    }
    let source: image.ImageSource;
    if (/^https?:\/\//i.test(uri)) {
      const request = http.createHttp();
      try {
        const result = await request.request(uri, {
          header: input.headers,
          expectDataType: http.HttpDataType.ARRAY_BUFFER
        });
        if (result.responseCode < 200 || result.responseCode >= 300) {
          throw new ExpoError('ERR_IMAGE_LOAD', 'HTTP status ' + String(result.responseCode));
        }
        source = image.createImageSource(result.result as ArrayBuffer);
      } finally {
        request.destroy();
      }
    } else if (uri.startsWith('data:')) {
      const marker = uri.indexOf(';base64,');
      if (marker < 0) {
        throw new ExpoError('ERR_IMAGE_SOURCE', 'Expected base64 image data');
      }
      const bytes = await new util.Base64Helper().decode(uri.substring(marker + 8));
      source = image.createImageSource(bytes.slice().buffer as ArrayBuffer);
    } else if (uri.startsWith('resource://RAWFILE/') || uri.startsWith('asset://') || uri.startsWith('rawfile://')) {
      const path = rawAssetPath(uri);
      const bytes = await context.ability.resourceManager.getRawFileContent(path);
      source = image.createImageSource(bytes.slice().buffer as ArrayBuffer);
    } else {
      const file = await fs.open(uri, fs.OpenMode.READ_ONLY);
      try {
        source = image.createImageSource(file.fd);
        return await ImageLoader.decode(source);
      } finally {
        await fs.close(file);
      }
    }
    return ImageLoader.decode(source);
  }

  private static async decode(source: image.ImageSource): Promise<image.PixelMap> {
    try {
      return await source.createPixelMap({ editable: true });
    } finally {
      await source.release();
    }
  }

  public static async save(context: ExpoModuleContext, map: image.PixelMap, options: SaveOptions): Promise<SavedImage> {
    const format = options.format ?? 'jpeg';
    const quality = options.compress ?? 1;
    if (!['jpeg', 'png', 'webp'].includes(format) || !Number.isFinite(quality) || quality < 0 || quality > 1) {
      throw new ExpoError('ERR_IMAGE_OPTIONS', 'Invalid output format or compression');
    }
    const packer = image.createImagePacker();
    try {
      const bytes = await packer.packToData(map, { format: 'image/' + format, quality: Math.round(quality * 100) });
      const path = context.ability.cacheDir + '/' + util.generateRandomUUID(true) + '.' + format;
      const output = new SavedImage(path, (await map.getImageInfo()).size);
      const file = await fs.open(path, fs.OpenMode.CREATE | fs.OpenMode.WRITE_ONLY);
      try {
        if (await fs.write(file.fd, bytes) !== bytes.byteLength) {
          throw new ExpoError('ERR_IMAGE_WRITE', 'Partial image write');
        }
      } finally {
        await fs.close(file);
      }
      if (options.base64) {
        output.base64 = await new util.Base64Helper().encodeToString(new Uint8Array(bytes));
      }
      return output;
    } finally {
      await packer.release();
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
      if (!uri || uri.split('/').includes('..') || uri.startsWith('content://')) {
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
