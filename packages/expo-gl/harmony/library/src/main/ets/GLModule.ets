import { image } from '@kit.ImageKit';
import {
  AsyncFunction,
  Events,
  ExpoError,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  requireBytes,
  View,
} from '@expo-rnoh/expo-modules-core';
import { ImageLoader, SaveOptions } from '@expo-rnoh/expo-image-loader';

const MAX_FRAME_BYTES: number = 64 * 1024 * 1024;

export class GLModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoGL');
      View('default', () => {
        Events('onSurfaceCreate', 'onSurfaceDestroy');
      });
      AsyncFunction('saveFrame', async (args: Object[]) => {
        const width = args[0] as number;
        const height = args[1] as number;
        if (
          !Number.isSafeInteger(width) ||
          !Number.isSafeInteger(height) ||
          width < 1 ||
          height < 1 ||
          width * height * 4 > MAX_FRAME_BYTES
        ) {
          throw new ExpoError('ERR_GL_FRAME_SIZE', 'Invalid snapshot dimensions');
        }
        const raw = requireBytes(args, 2, 'pixels');
        const expectedBytes = width * height * 4;
        if (raw.byteLength !== expectedBytes) {
          throw new ExpoError('ERR_GL_FRAME_DATA', 'Incomplete snapshot');
        }
        let buffer: ArrayBuffer;
        if (raw.byteOffset === 0 && raw.byteLength === raw.buffer.byteLength) {
          buffer = raw.buffer as ArrayBuffer;
        } else {
          const tight = new Uint8Array(raw.byteLength);
          tight.set(raw);
          buffer = tight.buffer as ArrayBuffer;
        }
        const pixels = await image.createPixelMap(buffer, {
          size: { width: width, height: height },
          srcPixelFormat: image.PixelMapFormat.RGBA_8888,
          pixelFormat: image.PixelMapFormat.RGBA_8888
        });
        const options: SaveOptions = args.length > 3 && args[3] ? args[3] as SaveOptions : {};
        try {
          return await ImageLoader.save(this.appContext, pixels, options);
        } finally {
          try {
            await pixels.release();
          } catch (releaseError) {
            console.warn((releaseError as Error).message);
          }
        }
      });
    });
  }
}
