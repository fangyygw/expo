import { PiPWindow } from '@kit.ArkUI';
import {
  AsyncFunction,
  bindPlayer,
  Events,
  ExpoError,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  Props,
  View
} from '@expo-rnoh/expo-modules-core';
import { ImageHandle } from '@expo-rnoh/expo-image-loader';
import { frameAt } from './VideoFrames';
import { VideoCache } from './VideoCache';

interface ThumbnailOptions {
  maxWidth?: number;
  maxHeight?: number;
}

export class VideoModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      const context = this.appContext;
      const cache = new VideoCache(context);
      Name('ExpoVideo');
      bindPlayer(this, context, true, cache);
      Function('isPictureInPictureSupported', (): boolean => {
        return canIUse('SystemCapability.Window.SessionManager') && PiPWindow.isPiPEnabled();
      });
      Function('getCurrentVideoCacheSize', (): number => cache.size());
      AsyncFunction('setVideoCacheSizeAsync', (args: Object[]) => cache.resize(args[0] as number));
      AsyncFunction('clearVideoCacheAsync', () => cache.clear());
      View('VideoView', () => {
        Props(
          'player',
          'contentFit',
          'nativeControls',
          'allowsPictureInPicture',
          'startsPictureInPictureAutomatically',
          'fullscreenOptions',
          'requiresLinearPlayback',
          'buttonOptions',
          'contentPosition',
          'showsTimecodes'
        );
        Events(
          'onFirstFrameRender',
          'onFullscreenEnter',
          'onFullscreenExit',
          'onPictureInPictureStart',
          'onPictureInPictureStop'
        );
        AsyncFunction('enterFullscreen');
        AsyncFunction('exitFullscreen');
        AsyncFunction('startPictureInPicture');
        AsyncFunction('stopPictureInPicture');
      });
      AsyncFunction('thumbnail', async (args: Object[]) => {
        const time = args[1] as number;
        if (!Number.isFinite(time) || time < 0) {
          throw new ExpoError('ERR_VIDEO_TIME', 'Invalid thumbnail time');
        }
        const map = await frameAt(context, args[0] as string, time);
        try {
          const limits = args[2] as ThumbnailOptions;
          const size = (await map.getImageInfo()).size;
          const scale = Math.min(1, (limits?.maxWidth ?? size.width) / size.width,
            (limits?.maxHeight ?? size.height) / size.height);
          if (!Number.isFinite(scale) || scale <= 0) {
            throw new ExpoError('ERR_VIDEO_SIZE', 'Invalid thumbnail size');
          }
          if (scale < 1) {
            await map.scale(Math.max(1, Math.floor(size.width * scale)) / size.width,
              Math.max(1, Math.floor(size.height * scale)) / size.height);
          }
          return new ImageHandle(context, map, (await map.getImageInfo()).size);
        } catch (error) {
          await map.release();
          throw error as Error;
        }
      });
    });
  }
}
