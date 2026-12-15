import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { frameAt } from '@expo-rnoh/expo-video';
import { ImageLoader } from '@expo-rnoh/expo-image-loader';

interface Options { time?: number; quality?: number; }
export class VideoThumbnailsModule extends ExpoModule {
  public name: string = 'ExpoVideoThumbnails';
  constructor(context: ExpoModuleContext) {
    super(context);
    this.methods.set('getThumbnail', async (args: Object[]) => {
      const options = args[1] as Options;
      const map = await frameAt(context, args[0] as string, options.time ?? 0);
      try {
        return await ImageLoader.save(context, map, {format: 'jpeg', compress: options.quality ?? 1});
      } finally {
        await map.release();
      }
    });
  }
}
