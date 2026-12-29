import { image } from '@kit.ImageKit';
import {
  AsyncFunction,
  Class,
  ExpoError,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  Property,
} from '@expo-rnoh/expo-modules-core';
import {
  ExpoImageRef,
  ImageInput,
  ImageLoader,
  resolvePixelMap,
  SaveOptions,
} from '@expo-rnoh/expo-image-loader';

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
      if (typeof action.degrees !== 'number' || !Number.isFinite(action.degrees)) {
        throw new ExpoError('ERR_IMAGE_MANIPULATOR_ROTATE', 'Invalid rotation angle');
      }
      const degrees = action.degrees as number;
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
      if (
        typeof action.originX !== 'number' ||
        typeof action.originY !== 'number' ||
        typeof action.width !== 'number' ||
        typeof action.height !== 'number'
      ) {
        throw new ExpoError('ERR_IMAGE_MANIPULATOR_CROP', 'Crop rectangle fields must be numbers');
      }
      const rawX = action.originX as number;
      const rawY = action.originY as number;
      const rawW = action.width as number;
      const rawH = action.height as number;
      if (
        !Number.isFinite(rawX) ||
        !Number.isFinite(rawY) ||
        !Number.isFinite(rawW) ||
        !Number.isFinite(rawH)
      ) {
        throw new ExpoError('ERR_IMAGE_MANIPULATOR_CROP', 'Crop rectangle fields must be finite');
      }
      const x = Math.trunc(rawX);
      const y = Math.trunc(rawY);
      const width = Math.trunc(rawW);
      const height = Math.trunc(rawH);
      if (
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
      if (size.width <= 0 || size.height <= 0) {
        throw new ExpoError('ERR_IMAGE_MANIPULATOR_SIZE', 'Source image has invalid dimensions');
      }
      const hasWidth = action.width !== undefined && action.width !== null;
      const hasHeight = action.height !== undefined && action.height !== null;
      if (!hasWidth && !hasHeight) {
        throw new ExpoError('ERR_IMAGE_MANIPULATOR_SIZE', 'Expected width or height for resize');
      }
      const rawWidth = hasWidth ? (action.width as number) : undefined;
      const rawHeight = hasHeight ? (action.height as number) : undefined;
      if (rawWidth !== undefined && (typeof rawWidth !== 'number' || !Number.isFinite(rawWidth) || rawWidth <= 0)) {
        throw new ExpoError('ERR_IMAGE_MANIPULATOR_SIZE', 'Expected positive width');
      }
      if (rawHeight !== undefined && (typeof rawHeight !== 'number' || !Number.isFinite(rawHeight) || rawHeight <= 0)) {
        throw new ExpoError('ERR_IMAGE_MANIPULATOR_SIZE', 'Expected positive height');
      }
      const targetWidth = rawWidth !== undefined
        ? Math.max(1, Math.round(rawWidth))
        : Math.max(1, Math.round(size.width * (rawHeight as number) / size.height));
      const targetHeight = rawHeight !== undefined
        ? Math.max(1, Math.round(rawHeight))
        : Math.max(1, Math.round(size.height * (rawWidth as number) / size.width));
      if (!Number.isFinite(targetWidth) || !Number.isFinite(targetHeight) || targetWidth <= 0 || targetHeight <= 0) {
        throw new ExpoError('ERR_IMAGE_MANIPULATOR_SIZE', 'Expected positive dimensions');
      }
      if (targetWidth !== size.width || targetHeight !== size.height) {
        await map.scale(targetWidth / size.width, targetHeight / size.height, image.AntiAliasingLevel.HIGH);
        const scaled = (await map.getImageInfo()).size;
        if (scaled.width !== targetWidth || scaled.height !== targetHeight) {
          if (scaled.width < targetWidth || scaled.height < targetHeight) {
            const fixX = scaled.width < targetWidth ? (targetWidth + 0.5) / scaled.width : 1;
            const fixY = scaled.height < targetHeight ? (targetHeight + 0.5) / scaled.height : 1;
            await map.scale(fixX, fixY, image.AntiAliasingLevel.HIGH);
          }
          const adjusted = (await map.getImageInfo()).size;
          if (adjusted.width >= targetWidth && adjusted.height >= targetHeight && (adjusted.width !== targetWidth || adjusted.height !== targetHeight)) {
            await map.crop({ x: 0, y: 0, size: { width: targetWidth, height: targetHeight } });
          }
        }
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
      Class('Image', true, () => {
        Property('width', (args: Object[]): number => (args[0] as ExpoImageRef).width);
        Property('height', (args: Object[]): number => (args[0] as ExpoImageRef).height);
        AsyncFunction('saveAsync', async (args: Object[]) => {
          const self = args[0] as ExpoImageRef;
          const options: SaveOptions = (args[1] as SaveOptions | undefined) ?? {};
          const map = self.acquire();
          try {
            return await ImageLoader.save(this.appContext, map, options);
          } finally {
            self.finishOp();
          }
        });
      });
      AsyncFunction('renderAsync', async (args: Object[]): Promise<ExpoImageRef> => {
        const map = await ImageLoader.load(this.appContext, args[0] as ImageInput);
        try {
          const operations = (args[1] as Operation[] | undefined) ?? [];
          for (const action of operations) {
            await apply(map, action);
          }
          return new ExpoImageRef(
            map,
            (await map.getImageInfo()).size,
            'ExpoImageManipulator',
            'Image'
          );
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
        const options: SaveOptions = (args[1] as SaveOptions | undefined) ?? {};
        if (args[0] instanceof ExpoImageRef) {
          const ref = args[0] as ExpoImageRef;
          const map = ref.acquire();
          try {
            return await ImageLoader.save(this.appContext, map, options);
          } finally {
            ref.finishOp();
          }
        }
        const shared = typeof args[0] === 'number'
          ? this.appContext.sharedObjects.getOrNull(args[0] as number)
          : null;
        if (shared instanceof ExpoImageRef) {
          const map = shared.acquire();
          try {
            return await ImageLoader.save(this.appContext, map, options);
          } finally {
            shared.finishOp();
          }
        }
        const map = resolvePixelMap(this.appContext, args[0]);
        return ImageLoader.save(this.appContext, map, options);
      });
    });
  }
}
