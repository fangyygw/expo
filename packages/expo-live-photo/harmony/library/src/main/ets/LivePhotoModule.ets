import {
  Events,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  Props,
  View,
} from '@expo-rnoh/expo-modules-core';

export class LivePhotoModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoLivePhoto');
      Function('isAvailable', () => canIUse('SystemCapability.Multimedia.Media.AVPlayer'));
      View('default', () => {
        Props('source', 'isMuted', 'contentFit', 'useDefaultGestureRecognizer', 'action', 'command');
        Events(
          'onPlaybackStart',
          'onPlaybackStop',
          'onLoadStart',
          'onPreviewPhotoLoad',
          'onLoadComplete',
          'onLoadError'
        );
      });
    });
  }
}
