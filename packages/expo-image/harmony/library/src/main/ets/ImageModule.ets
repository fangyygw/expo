import { fileIo as fs, fileUri } from '@kit.CoreFileKit';
import { image } from '@kit.ImageKit';
import { http } from '@kit.NetworkKit';
import { util } from '@kit.ArkTS';
import { cryptoFramework } from '@kit.CryptoArchitectureKit';
import {
  AsyncFunction,
  Class,
  Events,
  ExpoError,
  ExpoModuleContext,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  Property,
  Props,
  rawAssetPath,
  View,
} from '@expo-rnoh/expo-modules-core';
import { ExpoImageRef, ImageLoader, ImageInput, resolvePixelMap } from '@expo-rnoh/expo-image-loader';
import { encodeBlurhash, encodeThumbhash } from './ImageHashEncoder';

interface Limits {
  maxWidth?: number;
  maxHeight?: number;
  tintColor?: number;
}

interface DecodedSource {
  pixelMap: image.PixelMap;
  mediaType: string | null;
  isAnimated: boolean;
}

class RgbaBuffer {
  public width: number;
  public height: number;
  public data: Uint8Array;
  constructor(size: image.Size, data: Uint8Array) {
    this.width = size.width;
    this.height = size.height;
    this.data = data;
  }
}

class CachedFile {
  public path: string;
  public modified: number;
  public size: number;
  constructor(path: string, modified: number, size: number) {
    this.path = path;
    this.modified = modified;
    this.size = size;
  }
}

const CACHE_FILE_REGEX: RegExp = new RegExp('^[a-f0-9]{64}\\.png$');
const HTTP_URI_REGEX: RegExp = new RegExp('^https?:\\/\\/', 'i');

export class ImageModule extends Module {
  private dir: string;
  private maxDiskSize: number = 0;

  constructor(context: ExpoModuleContext) {
    super(context);
    this.dir = context.ability.cacheDir + '/ExpoImage';
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoImage');
      Class('Image', true, () => {
        Property('width', (args: Object[]): number => (args[0] as ExpoImageRef).width);
        Property('height', (args: Object[]): number => (args[0] as ExpoImageRef).height);
        Property('scale', (args: Object[]): number => (args[0] as ExpoImageRef).scale);
        Property('mediaType', (args: Object[]): string | null => (args[0] as ExpoImageRef).mediaType);
        Property('isAnimated', (args: Object[]): boolean => (args[0] as ExpoImageRef).isAnimated);
      });
      View('Animation', () => {
        Props('uri', 'headers', 'paused');
        Events('onAnimationLoad', 'onAnimationError');
      });
      Function('setDiskLimit', (args: Object[]) => {
        const limit = args[0] as number;
        if (!Number.isSafeInteger(limit) || limit < 0) {
          throw new ExpoError('ERR_IMAGE_CACHE', 'Invalid disk limit');
        }
        this.maxDiskSize = limit;
        this.trimDisk();
        return null;
      });
      AsyncFunction('generateBlurhashAsync', async (args: Object[]): Promise<string> => {
        const buf = await this.extractHashPixels(args[0]);
        let nx = 4;
        let ny = 3;
        if (args.length > 1 && args[1] !== null && args[1] !== undefined) {
          if (Array.isArray(args[1])) {
            const pair = args[1] as Object[];
            if (pair.length >= 2) {
              nx = pair[0] as number;
              ny = pair[1] as number;
            }
          } else if (typeof args[1] === 'object') {
            const obj = args[1] as Record<string, Object>;
            if (typeof obj['width'] === 'number') {
              nx = obj['width'] as number;
            }
            if (typeof obj['height'] === 'number') {
              ny = obj['height'] as number;
            }
          }
        }
        return encodeBlurhash(buf.data, buf.width, buf.height, nx, ny);
      });
      AsyncFunction('generateThumbhashAsync', async (args: Object[]): Promise<string> => {
        const buf = await this.extractHashPixels(args[0]);
        return encodeThumbhash(buf.width, buf.height, buf.data);
      });
      AsyncFunction('loadAsync', (args: Object[]) =>
        this.load(args[0] as ImageInput, args.length > 1 ? (args[1] as Limits) : undefined)
      );
      AsyncFunction('getCachePathAsync', async (args: Object[]): Promise<string | null> => {
        const path = this.cachePath(args[0] as string);
        return (await fs.access(path)) ? path : null;
      });
      AsyncFunction('writeToCacheAsync', async (args: Object[]): Promise<string> => {
        const input = args[0] as ImageInput;
        const path = this.cachePath(args[1] as string);
        const map = await ImageLoader.load(this.appContext, input);
        try {
          const result = await ImageLoader.save(this.appContext, map, { format: 'png' });
          this.ensureCacheDir();
          await fs.rename(new fileUri.FileUri(result.uri).path, path);
          this.trimDisk(path);
          return fileUri.getUriFromPath(path);
        } finally {
          await map.release();
        }
      });
      AsyncFunction('clearDiskCache', async (): Promise<boolean> => {
        try {
          if (await fs.access(this.dir)) {
            await fs.rmdir(this.dir);
          }
        } catch (error) {
          if (await fs.access(this.dir)) {
            throw error as Error;
          }
        }
        return true;
      });
      AsyncFunction('exportImage', async (args: Object[]): Promise<string> => {
        const map = resolvePixelMap(this.appContext, args[0]);
        const packer = image.createImagePacker();
        try {
          const bytes = await packer.packToData(map, { format: 'image/png', quality: 100 });
          return 'data:image/png;base64,' + await new util.Base64Helper().encodeToString(new Uint8Array(bytes));
        } finally {
          await packer.release();
        }
      });
    });
  }

  private async extractHashPixels(rawSource: Object): Promise<RgbaBuffer> {
    let input: ImageInput;
    if (typeof rawSource === 'string') {
      input = { uri: rawSource as string };
    } else if (rawSource instanceof ExpoImageRef) {
      input = { id: (rawSource as ExpoImageRef).sharedObjectId };
    } else {
      input = rawSource as ImageInput;
    }
    const map = await ImageLoader.load(this.appContext, input);
    try {
      const original = (await map.getImageInfo()).size;
      if (original.width < 1 || original.height < 1) {
        throw new ExpoError('ERR_IMAGE_PIXELS', 'Invalid image dimensions');
      }
      const scale = Math.min(1, 100 / Math.max(original.width, original.height));
      if (scale < 1) {
        await map.scale(
          Math.max(1, Math.round(original.width * scale)) / original.width,
          Math.max(1, Math.round(original.height * scale)) / original.height
        );
      }
      const info = await map.getImageInfo();
      const bgra = info.pixelFormat === image.PixelMapFormat.BGRA_8888;
      if (!bgra && info.pixelFormat !== image.PixelMapFormat.RGBA_8888) {
        await map.convertPixelFormat(image.PixelMapFormat.RGBA_8888);
      }
      const buffer = new ArrayBuffer(map.getPixelBytesNumber());
      await map.readPixelsToBuffer(buffer);
      const data = new Uint8Array(buffer);
      if (data.length !== info.size.width * info.size.height * 4) {
        throw new ExpoError('ERR_IMAGE_PIXELS', 'Unexpected pixel layout');
      }
      if (bgra) {
        for (let i = 0; i < data.length; i += 4) {
          const b = data[i];
          data[i] = data[i + 2];
          data[i + 2] = b;
        }
      }
      return new RgbaBuffer(info.size, data);
    } finally {
      await map.release();
    }
  }

  private ensureCacheDir(): void {
    if (!fs.accessSync(this.dir)) {
      try {
        fs.mkdirSync(this.dir, true);
      } catch (error) {
        if (!fs.accessSync(this.dir)) {
          throw error as Error;
        }
      }
    }
  }

  private trimDisk(newest: string = ''): void {
    if (!this.maxDiskSize || !fs.accessSync(this.dir)) {
      return;
    }
    const files: CachedFile[] = [];
    let bytes = 0;
    let names: string[] = [];
    try {
      names = fs.listFileSync(this.dir);
    } catch {
      return;
    }
    for (const name of names) {
      if (!CACHE_FILE_REGEX.test(name)) {
        continue;
      }
      const filePath = this.dir + '/' + name;
      try {
        const stat = fs.statSync(filePath);
        const entry = new CachedFile(filePath, stat.mtime, stat.size);
        files.push(entry);
        bytes += entry.size;
      } catch {
        // File may have been removed concurrently.
      }
    }
    files.sort((a: CachedFile, b: CachedFile) => {
      if (a.path === newest) {
        return 1;
      }
      if (b.path === newest) {
        return -1;
      }
      return a.modified - b.modified;
    });
    for (const entry of files) {
      if (bytes <= this.maxDiskSize) {
        break;
      }
      try {
        fs.unlinkSync(entry.path);
      } catch {
        // Already removed concurrently.
      }
      bytes -= entry.size;
    }
  }

  private cachePath(key: string): string {
    const hash = cryptoFramework.createMd('SHA256');
    hash.updateSync({ data: new util.TextEncoder().encodeInto(key) });
    let id = '';
    hash.digestSync().data.forEach((byte: number) => {
      id += byte.toString(16).padStart(2, '0');
    });
    return this.dir + '/' + id + '.png';
  }

  private resolveLocalPath(uri: string): string {
    if (uri.startsWith('file:///')) {
      try {
        return new fileUri.FileUri(uri).path;
      } catch {
        return uri;
      }
    }
    return uri;
  }

  private async decodeSource(input: ImageInput): Promise<DecodedSource> {
    if (input.id !== undefined) {
      const cloned = await ImageLoader.load(this.context, input);
      const result: DecodedSource = {
        pixelMap: cloned,
        mediaType: 'image/png',
        isAnimated: false
      };
      return result;
    }
    const uri = input.uri ?? '';
    if (!uri) {
      throw new ExpoError('ERR_IMAGE_SOURCE', 'Image URI is required');
    }
    if (uri.startsWith('sf:/')) {
      throw new ExpoError('ERR_IMAGE_UNSUPPORTED', 'SF Symbols are only supported on iOS');
    }
    let file: fs.File | undefined = undefined;
    let source: image.ImageSource | undefined = undefined;
    try {
      if (HTTP_URI_REGEX.test(uri)) {
        const request = http.createHttp();
        try {
          const reply = await request.request(uri, {
            header: input.headers,
            expectDataType: http.HttpDataType.ARRAY_BUFFER
          });
          if (reply.responseCode < 200 || reply.responseCode >= 300) {
            throw new ExpoError('ERR_IMAGE_LOAD', 'HTTP status ' + String(reply.responseCode));
          }
          source = image.createImageSource(reply.result as ArrayBuffer);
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
        const bytes = await this.context.ability.resourceManager.getRawFileContent(path);
        source = image.createImageSource(bytes.slice().buffer as ArrayBuffer);
      } else {
        const target = this.resolveLocalPath(uri);
        file = await fs.open(target, fs.OpenMode.READ_ONLY);
        source = image.createImageSource(file.fd);
      }
      if (!source) {
        throw new ExpoError('ERR_IMAGE_DECODE', 'Failed to create image source');
      }
      let mediaType: string | null = null;
      try {
        const info = await source.getImageInfo();
        if (info.mimeType && info.mimeType.length > 0) {
          mediaType = info.mimeType;
        }
      } catch {
        mediaType = null;
      }
      let frameCount = 1;
      try {
        frameCount = await source.getFrameCount();
      } catch {
        frameCount = 1;
      }
      const pixelMap = await source.createPixelMap({ editable: true });
      const decoded: DecodedSource = {
        pixelMap: pixelMap,
        mediaType: mediaType,
        isAnimated: frameCount > 1
      };
      return decoded;
    } finally {
      if (source) {
        await source.release();
      }
      if (file) {
        await fs.close(file);
      }
    }
  }

  private async applyTintColor(map: image.PixelMap, tintColor: number): Promise<void> {
    let info = await map.getImageInfo();
    let isBgra = info.pixelFormat === image.PixelMapFormat.BGRA_8888;
    if (!isBgra && info.pixelFormat !== image.PixelMapFormat.RGBA_8888) {
      await map.convertPixelFormat(image.PixelMapFormat.RGBA_8888);
      info = await map.getImageInfo();
      isBgra = false;
    }
    const buffer = new ArrayBuffer(map.getPixelBytesNumber());
    await map.readPixelsToBuffer(buffer);
    const data = new Uint8Array(buffer);
    const unsignedColor = Math.trunc(tintColor) >>> 0;
    const tintA = (unsignedColor >>> 24) & 0xff;
    const tintR = (unsignedColor >>> 16) & 0xff;
    const tintG = (unsignedColor >>> 8) & 0xff;
    const tintB = unsignedColor & 0xff;
    const isPremul = info.alphaType === image.AlphaType.PREMUL;

    for (let i = 0; i + 3 < data.length; i += 4) {
      const srcA = data[i + 3];
      const outA = Math.round((srcA * tintA) / 255);
      let outR = 0;
      let outG = 0;
      let outB = 0;
      if (outA > 0) {
        if (isPremul) {
          outR = Math.round((tintR * outA) / 255);
          outG = Math.round((tintG * outA) / 255);
          outB = Math.round((tintB * outA) / 255);
        } else {
          outR = tintR;
          outG = tintG;
          outB = tintB;
        }
      }
      if (isBgra) {
        data[i] = outB;
        data[i + 1] = outG;
        data[i + 2] = outR;
      } else {
        data[i] = outR;
        data[i + 1] = outG;
        data[i + 2] = outB;
      }
      data[i + 3] = outA;
    }
    await map.writeBufferToPixels(buffer);
  }

  private async load(source: ImageInput, limits?: Limits): Promise<ExpoImageRef> {
    const decoded = await this.decodeSource(source);
    const map = decoded.pixelMap;
    try {
      const size = (await map.getImageInfo()).size;
      if (size.width > 0 && size.height > 0 && limits) {
        const widthRatio = (limits.maxWidth !== undefined && limits.maxWidth > 0)
          ? limits.maxWidth / size.width
          : 1;
        const heightRatio = (limits.maxHeight !== undefined && limits.maxHeight > 0)
          ? limits.maxHeight / size.height
          : 1;
        const scale = Math.min(1, widthRatio, heightRatio);
        if (scale > 0 && scale < 1) {
          await map.scale(scale, scale);
        }
      }
      if (limits && limits.tintColor !== undefined && Number.isFinite(limits.tintColor)) {
        await this.applyTintColor(map, limits.tintColor);
      }
      const finalSize = (await map.getImageInfo()).size;
      return new ExpoImageRef(
        map,
        finalSize,
        'ExpoImage',
        'Image',
        decoded.mediaType,
        decoded.isAnimated
      );
    } catch (error) {
      await map.release();
      throw error as Error;
    }
  }
}
