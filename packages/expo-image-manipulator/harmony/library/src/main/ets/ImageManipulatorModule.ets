import { image } from '@kit.ImageKit';
import { ExpoError, ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { ImageHandle, ImageInput, ImageLoader, SaveOptions } from '@expo-rnoh/expo-image-loader';

interface Operation {
  kind: string;
  width?: number;
  height?: number;
  originX?: number;
  originY?: number;
  degrees?: number;
  direction?: string;
}

async function apply(map: image.PixelMap, action: Operation): Promise<void> {
  const size = (await map.getImageInfo()).size;
  switch (action.kind) {
    case 'rotate':
      await map.rotate(action.degrees ?? 0);
      break;
    case 'flip':
      await map.flip(action.direction === 'horizontal', action.direction === 'vertical');
      break;
    case 'crop': {
      const x = action.originX ?? 0;
      const y = action.originY ?? 0;
      const width = action.width ?? 0;
      const height = action.height ?? 0;
      if (x < 0 || y < 0 || width < 1 || height < 1 || x + width > size.width || y + height > size.height) {
        throw new ExpoError('ERR_IMAGE_MANIPULATOR_CROP', 'Crop rectangle is outside the image');
      }
      await map.crop({ x: x, y: y, size: { width: width, height: height } });
      break;
    }
    case 'resize': {
      const width = action.width ?? Math.round(size.width * (action.height ?? size.height) / size.height);
      const height = action.height ?? Math.round(size.height * width / size.width);
      if (width <= 0 || height <= 0) {
        throw new ExpoError('ERR_IMAGE_MANIPULATOR_SIZE', 'Expected positive dimensions');
      }
      await map.scale(width / size.width, height / size.height);
      break;
    }
    default:
      throw new ExpoError('ERR_IMAGE_MANIPULATOR_ACTION', 'Unknown image operation');
  }
}

export class ImageManipulatorModule extends ExpoModule {
  public name: string = 'ExpoImageManipulator';
  constructor(context: ExpoModuleContext) {
    super(context);
    this.methods.set('renderAsync', async (args: Object[]): Promise<ImageHandle> => {
      const map = await ImageLoader.load(context, args[0] as ImageInput);
      try {
        for (const action of args[1] as Operation[]) {
          await apply(map, action);
        }
        return new ImageHandle(context, map, (await map.getImageInfo()).size);
      } catch (error) {
        await map.release();
        throw error as Error;
      }
    });
    this.methods.set('saveAsync', async (args: Object[]) => {
      const map = context.resources.get(args[0] as number, 'image') as image.PixelMap;
      return ImageLoader.save(context, map, args[1] as SaveOptions);
    });
  }
}
