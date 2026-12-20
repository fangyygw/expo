import { ExpoModule, ExpoModuleContext, ExpoViewConfig } from '@expo-rnoh/expo-modules-core';

export class LivePhotoModule extends ExpoModule {
  public name: string = 'ExpoLivePhoto';

  constructor(context: ExpoModuleContext) {
    super(context);
    this.syncMethods.set('isAvailable', () => canIUse('SystemCapability.Multimedia.Media.AVPlayer'));
    this.views['default'] = new ExpoViewConfig(
      ['source', 'isMuted', 'contentFit', 'useDefaultGestureRecognizer', 'action', 'command'],
      [
        'onPlaybackStart',
        'onPlaybackStop',
        'onLoadStart',
        'onPreviewPhotoLoad',
        'onLoadComplete',
        'onLoadError',
      ]
    );
  }
}
