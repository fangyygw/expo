import { fileIo as fs, fileUri } from '@kit.CoreFileKit';
import { image } from '@kit.ImageKit';
import { util } from '@kit.ArkTS';
import { cryptoFramework } from '@kit.CryptoArchitectureKit';
import { ExpoError, ExpoModule, ExpoModuleContext, ExpoViewConfig } from '@expo-rnoh/expo-modules-core';
import { ImageLoader, ImageInput, ImageHandle } from '@expo-rnoh/expo-image-loader';

interface Limits {
  maxWidth?: number;
  maxHeight?: number;
}

class HashPixels {
  public width: number;
  public height: number;
  public rgba: string;
  constructor(size: image.Size, bytes: Uint8Array) {
    this.width = size.width;
    this.height = size.height;
    this.rgba = new util.Base64Helper().encodeToStringSync(bytes);
  }
}

class CachedFile {
  public path: string;
  public modified: number;
  public size: number;
  constructor(path: string) {
    this.path = path;
    const stat = fs.statSync(path);
    this.modified = stat.mtime;
    this.size = stat.size;
  }
}

export class ImageModule extends ExpoModule {
  public name: string = 'ExpoImage';
  private dir: string;
  private maxDiskSize: number = 0;

  constructor(context: ExpoModuleContext) {
    super(context);
    this.views['Animation'] = new ExpoViewConfig(['uri', 'headers', 'paused'], ['onAnimationLoad', 'onAnimationError']);
    this.dir = context.ability.cacheDir + '/ExpoImage';
    this.syncMethods.set('setDiskLimit', (args: Object[]) => {
      const limit = args[0] as number;
      if (!Number.isSafeInteger(limit) || limit < 0) throw new ExpoError('ERR_IMAGE_CACHE', 'Invalid disk limit');
      this.maxDiskSize = limit;
      this.trimDisk();
      return null;
    });
    this.methods.set('hashPixels', async (args: Object[]): Promise<HashPixels> => {
      const map = await ImageLoader.load(this.context, args[0] as ImageInput);
      try {
        const original = (await map.getImageInfo()).size;
        const scale = Math.min(1, 100 / Math.max(original.width, original.height));
        if (scale < 1) {
          await map.scale(Math.max(1, Math.round(original.width * scale)) / original.width,
            Math.max(1, Math.round(original.height * scale)) / original.height);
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
        return new HashPixels(info.size, data);
      } finally {
        await map.release();
      }
    });
    this.methods.set('loadAsync', (args: Object[]) => this.load(args[0] as ImageInput, args[1] as Limits));
    this.methods.set('getCachePathAsync', async (args: Object[]): Promise<string | null> => {
      const path = this.cachePath(args[0] as string);
      return await fs.access(path) ? path : null;
    });
    this.methods.set('writeToCacheAsync', async (args: Object[]): Promise<string> => {
      const input = args[0] as ImageInput;
      const path = this.cachePath(args[1] as string);
      const map = await ImageLoader.load(this.context, input);
      try {
        const result = await ImageLoader.save(this.context, map, { format: 'png' });
        if (!fs.accessSync(this.dir)) fs.mkdirSync(this.dir, true);
        await fs.rename(new fileUri.FileUri(result.uri).path, path);
        this.trimDisk(path);
        return fileUri.getUriFromPath(path);
      } finally {
        await map.release();
      }
    });
    this.methods.set('clearDiskCache', async (): Promise<boolean> => {
      if (await fs.access(this.dir)) await fs.rmdir(this.dir);
      return true;
    });
    this.methods.set('exportImage', async (args: Object[]): Promise<string> => {
      const map = this.context.resources.get(args[0] as number, 'image') as image.PixelMap;
      const packer = image.createImagePacker();
      try {
        const bytes = await packer.packToData(map, { format: 'image/png', quality: 100 });
        return 'data:image/png;base64,' + await new util.Base64Helper().encodeToString(new Uint8Array(bytes));
      } finally {
        await packer.release();
      }
    });
  }

  private trimDisk(newest: string = ''): void {
    if (!this.maxDiskSize || !fs.accessSync(this.dir)) return;
    const files: CachedFile[] = [];
    let bytes = 0;
    for (const name of fs.listFileSync(this.dir)) {
      if (!/^[a-f0-9]{64}[.]png$/.test(name)) continue;
      const entry = new CachedFile(this.dir + '/' + name);
      files.push(entry);
      bytes += entry.size;
    }
    files.sort((a: CachedFile, b: CachedFile) => {
      if (a.path === newest) return 1;
      if (b.path === newest) return -1;
      return a.modified - b.modified;
    });
    for (const entry of files) {
      if (bytes <= this.maxDiskSize) break;
      fs.unlinkSync(entry.path);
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

  private async load(source: ImageInput, limits: Limits): Promise<ImageHandle> {
    const map = await ImageLoader.load(this.context, source);
    try {
      const size = (await map.getImageInfo()).size;
      const scale = Math.min(1, (limits?.maxWidth ?? size.width) / size.width,
        (limits?.maxHeight ?? size.height) / size.height);
      if (scale > 0 && scale < 1) await map.scale(scale, scale);
      return new ImageHandle(this.context, map, (await map.getImageInfo()).size);
    } catch (error) {
      await map.release();
      throw error as Error;
    }
  }
}
