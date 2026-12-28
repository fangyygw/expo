const channels = new Set();
let lastPlayerUpdate;
class ObjectBase {
  listeners = new Map();
  release() {}
  addListener(name, fn) {
    this.listeners.set(name, fn);
    return { remove: () => this.listeners.delete(name) };
  }
  emit(name, payload) {
    this.listeners.get(name)?.(payload);
  }
}
class NativePlayer extends ObjectBase {
  __expo_shared_object_id__ = 57;
  addListener(name, fn) {
    if (name === '__playerUpdate') {
      channels.add(fn);
      lastPlayerUpdate = fn;
      return {
        remove: () => {
          channels.delete(fn);
          if (lastPlayerUpdate === fn) lastPlayerUpdate = undefined;
        },
      };
    }
    return super.addListener(name, fn);
  }
  command(...args) {
    native.command(...args);
  }
  load(...args) {
    return native.load(...args);
  }
  async setPlaybackSession() {}
}
const native = {
  NativePlayer,
  command: jest.fn(),
  load: jest.fn(async () => null),
  isPictureInPictureSupported: jest.fn(() => true),
  getCurrentVideoCacheSize: jest.fn(() => 1234),
  setVideoCacheSizeAsync: jest.fn(async () => undefined),
  clearVideoCacheAsync: jest.fn(async () => undefined),
};

jest.doMock('react-native', () => ({
  DeviceEventEmitter: {
    addListener(name, fn) {
      channels.set(name, fn);
      return { remove: () => channels.delete(name) };
    },
  },
}));
jest.doMock('../../../../../apps/expo-example/node_modules/expo-modules-core/src/SharedObject', () => ({ SharedObject: ObjectBase }));
jest.doMock('../../../../../apps/expo-example/node_modules/expo-modules-core/src/requireNativeModule', () => ({
  requireNativeModule: () => native,
}));
jest.doMock(
  'expo-modules-core',
  () => ({
    SharedRef: ObjectBase,
    requireNativeModule: () => native,
    requireOptionalNativeModule: () => undefined,
  }),
  { virtual: true }
);
jest.doMock(
  'expo-modules-core/src/HarmonyPlayer',
  () => require('../../../../expo-modules-core/overlay/src/HarmonyPlayer'),
  { virtual: true }
);
const video = require('../NativeVideoModule.harmony').default;

it('uses runtime capabilities and validates cache size before calling native code', async () => {
  expect(video.isPictureInPictureSupported()).toBe(true);
  expect(video.getCurrentVideoCacheSize()).toBe(1234);
  await expect(video.setVideoCacheSizeAsync(-1)).rejects.toThrow(RangeError);
  await expect(video.setVideoCacheSizeAsync(NaN)).rejects.toThrow(RangeError);
  expect(native.setVideoCacheSizeAsync).not.toHaveBeenCalled();
  await video.setVideoCacheSizeAsync(1024);
  expect(native.setVideoCacheSizeAsync).toHaveBeenCalledWith(1024);
  await video.clearVideoCacheAsync();
  expect(native.clearVideoCacheAsync).toHaveBeenCalledTimes(1);
});

it('preserves valid properties on invalid assignment and disposes event subscriptions', () => {
  const player = new video.VideoPlayer(null);
  player.volume = 0.25;
  expect(() => {
    player.volume = -1;
  }).toThrow(RangeError);
  expect(player.volume).toBe(0.25);
  player.playbackRate = 1.2;
  expect(native.command).toHaveBeenCalledWith('rate', 1.2);
  expect(() => {
    player.currentTime = NaN;
  }).toThrow(RangeError);
  player.release();
  expect(channels.size).toBe(0);
  expect(() => player.play()).toThrow('Released');
});

it('reports current track before sourceLoad and drops stale metadata on replacement', async () => {
  const player = new video.VideoPlayer({
    uri: 'https://example.invalid/test.mp4',
    useCaching: true,
  });
  const loaded = jest.fn();
  player.addListener('sourceLoad', loaded);
  lastPlayerUpdate({
    state: 'prepared',
    duration: 8,
    position: 1,
    width: 640,
    height: 480,
    buffered: 3,
  });
  expect(loaded).toHaveBeenCalledTimes(1);
  expect(loaded.mock.calls[0][0].availableVideoTracks[0].size.width).toBe(640);
  expect(player.bufferedPosition).toBe(3);
  await player.replaceAsync(null);
  expect(player.videoTrack).toBeNull();
  expect(player.bufferedPosition).toBe(-1);
  player.release();
});

it('exposes default playback options and enforces doNotMix audioMixingMode', () => {
  const first = new video.VideoPlayer(null);
  const second = new video.VideoPlayer(null);
  expect(first.audioMixingMode).toBe('auto');
  expect(first.bufferOptions).toEqual({});
  expect(first.seekTolerance).toEqual({ toleranceBefore: 0, toleranceAfter: 0 });
  expect(first.scrubbingModeOptions).toEqual({ scrubbingModeEnabled: false });
  expect(first.isExternalPlaybackActive).toBe(false);
  expect(() => {
    first.audioMixingMode = 'invalid';
  }).toThrow(RangeError);

  first.playing = true;
  second.audioMixingMode = 'doNotMix';
  second.play();
  expect(native.command).toHaveBeenCalledWith('pause', 0);
  first.release();
  second.release();
});
