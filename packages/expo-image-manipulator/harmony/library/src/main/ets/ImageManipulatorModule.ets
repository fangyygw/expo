import { image } from '@kit.ImageKit';
import {
  AsyncFunction,
  ExpoError,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';
import { ImageHandle, ImageInput, ImageLoader, SaveOptions } from '@expo-rnoh/expo-image-loader';

interface Operation {
  kind: string;
  width?: number | null;
  height?: number | null;
  originX?: number;
  originY?: number;
  degrees?: number;
  direction?: string;
}

async function apply(map: image.PixelMap, action: Operation): Promise<void> {
  const size = (await map.getImageInfo()).size;
  switch (action.kind) {
    case 'rotate': {
      const degrees = action.degrees ?? 0;
      if (!Number.isFinite(degrees)) {
        throw new ExpoError('ERR_IMAGE_MANIPULATOR_ROTATE', 'Invalid rotation angle');
      }
      if (degrees % 360 !== 0) {
        await map.rotate(degrees);
      }
      break;
    }
    case 'flip': {
      if (action.direction !== 'horizontal' && action.direction !== 'vertical') {
        throw new ExpoError('ERR_IMAGE_MANIPULATOR_FLIP', 'Unsupported flip type');
      }
      await map.flip(action.direction === 'horizontal', action.direction === 'vertical');
      break;
    }
    case 'crop': {
      const x = action.originX ?? 0;
      const y = action.originY ?? 0;
      const width = action.width ?? 0;
      const height = action.height ?? 0;
      if (
        !Number.isFinite(x) ||
        !Number.isFinite(y) ||
        !Number.isFinite(width) ||
        !Number.isFinite(height) ||
        x < 0 ||
        y < 0 ||
        width < 1 ||
        height < 1 ||
        x + width > size.width ||
        y + height > size.height
      ) {
        throw new ExpoError('ERR_IMAGE_MANIPULATOR_CROP', 'Crop rectangle is outside the image');
      }
      await map.crop({ x: x, y: y, size: { width: width, height: height } });
      break;
    }
    case 'resize': {
      const hasWidth = action.width !== undefined && action.width !== null;
      const hasHeight = action.height !== undefined && action.height !== null;
      const rawWidth = hasWidth ? (action.width as number) : undefined;
      const rawHeight = hasHeight ? (action.height as number) : undefined;
      if (rawWidth !== undefined && (!Number.isFinite(rawWidth) || rawWidth <= 0)) {
        throw new ExpoError('ERR_IMAGE_MANIPULATOR_SIZE', 'Expected positive width');
      }
      if (rawHeight !== undefined && (!Number.isFinite(rawHeight) || rawHeight <= 0)) {
        throw new ExpoError('ERR_IMAGE_MANIPULATOR_SIZE', 'Expected positive height');
      }
      const targetHeight = rawHeight ?? (rawWidth !== undefined ? Math.round(size.height * rawWidth / size.width) : size.height);
      const targetWidth = rawWidth ?? (rawHeight !== undefined ? Math.round(size.width * rawHeight / size.height) : size.width);
      if (!Number.isFinite(targetWidth) || !Number.isFinite(targetHeight) || targetWidth <= 0 || targetHeight <= 0) {
        throw new ExpoError('ERR_IMAGE_MANIPULATOR_SIZE', 'Expected positive dimensions');
      }
      if (targetWidth !== size.width || targetHeight !== size.height) {
        await map.scale(targetWidth / size.width, targetHeight / size.height);
      }
      break;
    }
    default:
      throw new ExpoError('ERR_IMAGE_MANIPULATOR_ACTION', 'Unknown image operation');
  }
}

export class ImageManipulatorModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoImageManipulator');
      AsyncFunction('renderAsync', async (args: Object[]): Promise<ImageHandle> => {
        const map = await ImageLoader.load(this.appContext, args[0] as ImageInput);
        try {
          const operations = (args[1] as Operation[] | undefined) ?? [];
          for (const action of operations) {
            await apply(map, action);
          }
          return new ImageHandle(this.appContext, map, (await map.getImageInfo()).size);
        } catch (error) {
          try {
            await map.release();
          } catch (releaseError) {
            console.warn((releaseError as Error).message);
          }
          throw error as Error;
        }
      });
      AsyncFunction('saveAsync', async (args: Object[]) => {
        const map = this.appContext.resources.get(args[0] as number, 'image') as image.PixelMap;
        const options: SaveOptions = (args[1] as SaveOptions | undefined) ?? {};
        return ImageLoader.save(this.appContext, map, options);
      });
    });
  }
}
