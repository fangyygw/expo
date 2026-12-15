// TypeScript also exposes instance contracts through export type and declare class.
// Keep method, event and property cases for them, with the runtime entry that creates each object.
export const receivers: Record<string, string> = {
  'expo-app-metrics:NetworkRequestObserver':
    'useNetworkRequestObserver / AppMetrics.NetworkRequestObserver',
  'expo-audio:AudioRecorder': 'useAudioRecorder / AudioModule.AudioRecorder',
  'expo-audio:AudioPlayer': 'createAudioPlayer',
  'expo-audio:AudioPlaylist': 'createAudioPlaylist',
  'expo-audio:AudioStream': 'useAudioStream / AudioModule.AudioStream',
  'expo-camera:CameraNativeModule': 'ExpoCamera',
  'expo-camera:PictureRef': 'CameraView.takePictureAsync({ pictureRef: true })',
  'expo-file-system:FileHandle': 'File.open',
  'expo-image:ImageRef': 'Image.loadAsync',
  'expo-image-manipulator:ImageManipulatorContext': 'ImageManipulator.manipulate',
  'expo-image-manipulator:ImageRef': 'ImageManipulatorContext.renderAsync',
  'expo-modules-core:ExpoGlobal': 'globalThis.expo',
  'expo-observe:ObserveModule': 'Observe',
  'expo-video:VideoPlayer': 'createVideoPlayer',
  'expo-video:VideoThumbnail': 'VideoPlayer.generateThumbnailsAsync',
};
export function sourceFor(entry: string, key: string) {
  return receivers[entry + ':' + key.split(/[.#@]/)[0]];
}
