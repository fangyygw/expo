import { fileIo as fs, fileUri } from '@kit.CoreFileKit';
import { image } from '@kit.ImageKit';
import { util } from '@kit.ArkTS';
import { cryptoFramework } from '@kit.CryptoArchitectureKit';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { ImageLoader, ImageInput, ImageHandle } from '@expo-rnoh/expo-image-loader';

interface Limits {
  maxWidth?: number;
  maxHeight?: number;
}

export class ImageModule extends ExpoModule {
  public name: string = 'ExpoImage';
  private dir: string;

  constructor(context: ExpoModuleContext) {
    super(context);
    this.dir = context.ability.cacheDir + '/ExpoImage';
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
