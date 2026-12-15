import { PiPWindow } from '@kit.ArkUI';
import { bindPlayer, ExpoError, ExpoModule, ExpoModuleContext, ExpoViewConfig } from '@expo-rnoh/expo-modules-core';
import { ImageHandle } from '@expo-rnoh/expo-image-loader';
import { frameAt } from './VideoFrames';
import { VideoCache } from './VideoCache';

export class VideoModule extends ExpoModule {
  public name: string = 'ExpoVideo';
  constructor(context: ExpoModuleContext) {
    super(context);
    const cache = new VideoCache(context);
    bindPlayer(this, context, true, cache);
    this.syncMethods.set('isPictureInPictureSupported', () => {
      return canIUse('SystemCapability.Window.SessionManager') && PiPWindow.isPiPEnabled();
    });
    this.syncMethods.set('getCurrentVideoCacheSize', () => cache.size());
    this.methods.set('setVideoCacheSizeAsync', (args: Object[]) => cache.resize(args[0] as number));
    this.methods.set('clearVideoCacheAsync', () => cache.clear());
    this.views['VideoView'] = new ExpoViewConfig(
      ['player', 'contentFit', 'nativeControls', 'allowsPictureInPicture', 'startsPictureInPictureAutomatically',
       'fullscreenOptions', 'requiresLinearPlayback', 'buttonOptions', 'contentPosition'],
      ['onFirstFrameRender', 'onFullscreenEnter', 'onFullscreenExit', 'onPictureInPictureStart', 'onPictureInPictureStop'],
      ['enterFullscreen', 'exitFullscreen', 'startPictureInPicture', 'stopPictureInPicture']);
    this.methods.set('thumbnail', async (args: Object[]) => {
      const time = args[1] as number;
      if (!Number.isFinite(time) || time < 0) throw new ExpoError('ERR_VIDEO_TIME', 'Invalid thumbnail time');
      const map = await frameAt(context, args[0] as string, time);
      return new ImageHandle(context, map, (await map.getImageInfo()).size);
    });
  }
}
