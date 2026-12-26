import { util } from '@kit.ArkTS';
import { image } from '@kit.ImageKit';
import {
  AsyncFunction,
  Events,
  ExpoError,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnDestroy,
  View,
} from '@expo-rnoh/expo-modules-core';
import { ImageLoader, SaveOptions } from '@expo-rnoh/expo-image-loader';

const MAX_FRAME_BYTES: number = 64 * 1024 * 1024;
const MAX_CHUNK_CHARS: number = 256 * 1024;

class PendingFrame {
  public width: number;
  public height: number;
  public data: Uint8Array;
  public used: number = 0;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.data = new Uint8Array(width * height * 4);
  }
}

export class GLModule extends Module {
  private frames: Map<number, PendingFrame> = new Map();
  private allocated: number = 0;
  private nextId: number = 1;
  private decoder: util.Base64Helper = new util.Base64Helper();

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoGL');
      View('default', () => {
        Events('onSurfaceCreate');
      });
      AsyncFunction('beginFrame', async (args: Object[]): Promise<number> => {
        const width = args[0] as number;
        const height = args[1] as number;
        if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1 ||
            this.allocated + width * height * 4 > MAX_FRAME_BYTES || this.frames.size >= 16) {
          throw new ExpoError('ERR_GL_FRAME_SIZE', 'Invalid dimensions or too many pending snapshots');
        }
        const frame = new PendingFrame(width, height);
        const id = this.nextId++;
        this.frames.set(id, frame);
        this.allocated += frame.data.byteLength;
        return id;
      });
      AsyncFunction('appendFrame', async (args: Object[]): Promise<null> => {
        const frame = this.frame(args[0] as number);
        const chunk = args[1] as string;
        if (typeof chunk !== 'string' || !chunk.length || chunk.length > MAX_CHUNK_CHARS) {
          throw new ExpoError('ERR_GL_FRAME_DATA', 'Invalid snapshot chunk');
        }
        let pixels: Uint8Array;
        try {
          pixels = this.decoder.decodeSync(chunk);
        } catch (error) {
          throw new ExpoError('ERR_GL_FRAME_DATA', 'Invalid base64 snapshot chunk');
        }
        if (frame.used + pixels.byteLength > frame.data.byteLength) {
          throw new ExpoError('ERR_GL_FRAME_DATA', 'Unexpected extra pixels');
        }
        frame.data.set(pixels, frame.used);
        frame.used += pixels.byteLength;
        return null;
      });
      AsyncFunction('discardFrame', async (args: Object[]): Promise<null> => {
        const id = args[0] as number;
        const frame = this.frames.get(id);
        if (frame) {
          this.allocated -= frame.data.byteLength;
          this.frames.delete(id);
        }
        return null;
      });
      AsyncFunction('saveFrame', async (args: Object[]) => {
        const frame = this.frame(args[0] as number);
        if (frame.used !== frame.data.byteLength) {
          throw new ExpoError('ERR_GL_FRAME_DATA', 'Incomplete snapshot');
        }
        const pixels = await image.createPixelMap(frame.data.buffer as ArrayBuffer, {
          size: { width: frame.width, height: frame.height },
          srcPixelFormat: image.PixelMapFormat.RGBA_8888,
          pixelFormat: image.PixelMapFormat.RGBA_8888
        });
        const options: SaveOptions = args.length > 1 && args[1] ? args[1] as SaveOptions : {};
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
      OnDestroy(() => {
        this.frames.clear();
        this.allocated = 0;
      });
    });
  }

  private frame(id: number): PendingFrame {
    const frame = this.frames.get(id);
    if (!frame) {
      throw new ExpoError('ERR_GL_FRAME_NOT_FOUND', 'Snapshot was released');
    }
    return frame;
  }
}
