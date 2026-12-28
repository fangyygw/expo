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
let playerUpdate;
class NativePlayer extends ObjectBase {
  __expo_shared_object_id__ = 42;
  addListener(name, fn) {
    if (name === '__playerUpdate') {
      playerUpdate = fn;
      return {
        remove: () => {
          if (playerUpdate === fn) playerUpdate = undefined;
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
  setPlaybackSession(...args) {
    return native.setPlaybackSession(...args);
  }
}
const mockRecorder = {
  uri: 'file:///cache/rec.m4a',
  getAvailableInputs: jest.fn(() => [{ uid: '1', name: 'Mic', type: '15' }]),
  getCurrentInput: jest.fn(async () => ({ uid: '1', name: 'Mic', type: '15' })),
  setInput: jest.fn(async () => undefined),
  command: jest.fn(async () => undefined),
  release: jest.fn(),
};
const mockStream = new ObjectBase();
const native = {
  NativePlayer,
  command: jest.fn(),
  load: jest.fn(async () => null),
  setPlaybackSession: jest.fn(async () => undefined),
  prepareRecorder: jest.fn(async () => mockRecorder),
  getRecordingPermissionsAsync: jest.fn(async () => ({ status: 'granted', granted: true })),
  requestRecordingPermissionsAsync: jest.fn(async () => ({ status: 'granted', granted: true })),
  requestNotificationPermissionsAsync: jest.fn(async () => ({ status: 'granted', granted: true })),
  startStream: jest.fn(async () => mockStream),
};

jest.doMock('../../../../../apps/expo-example/node_modules/expo-modules-core/src/SharedObject', () => ({ SharedObject: ObjectBase }));
jest.doMock('../../../../../apps/expo-example/node_modules/expo-modules-core/src/requireNativeModule', () => ({
  requireNativeModule: () => native,
}));
jest.doMock(
  'expo-modules-core',
  () => ({
    SharedObject: ObjectBase,
    requireNativeModule: () => native,
    uuid: { v4: () => 'test-uuid' },
  }),
  { virtual: true }
);
jest.doMock(
  'expo-modules-core/src/HarmonyPlayer',
  () => require('../../../../expo-modules-core/overlay/src/HarmonyPlayer'),
  { virtual: true }
);
jest.doMock(
  'expo-asset',
  () => ({
    Asset: class Asset {
      static fromModule(id) {
        return { uri: `asset://mod-${id}`, name: `mod-${id}` };
      }
      static fromURI(uri) {
        return { uri };
      }
    },
  }),
  { virtual: true }
);

const audio = require('../AudioModule.harmony').default;

describe('AudioModule.harmony', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rejects playlist operations after destroy and resolves sources cleanly', () => {
    const playlist = new audio.AudioPlaylist([{ uri: 'file:///a.m4a', name: 'a' }], 500, 'none');
    playlist.add('file:///b.m4a');
    expect(playlist.trackCount).toBe(2);
    expect(playlist.sources).toEqual([
      { uri: 'file:///a.m4a', name: 'a' },
      { uri: 'file:///b.m4a', name: undefined },
    ]);

    // loop === 'none' does not wrap around at boundaries
    playlist.previous();
    expect(playlist.currentIndex).toBe(0);
    playlist.next();
    expect(playlist.currentIndex).toBe(1);
    playlist.next();
    expect(playlist.currentIndex).toBe(1);

    // loop === 'all' wraps around
    playlist.loop = 'all';
    playlist.next();
    expect(playlist.currentIndex).toBe(0);
    playlist.previous();
    expect(playlist.currentIndex).toBe(1);

    playlist.destroy();
    expect(() => playlist.add('file:///c.m4a')).toThrow(/released/i);
    expect(() => playlist.play()).toThrow(/released/i);
    expect(() => playlist.clear()).toThrow(/released/i);
  });

  it('supports audio sampling via amplitudeUpdate and enforces setIsAudioActiveAsync', async () => {
    const player = new audio.AudioPlayer(null);
    expect(player.isAudioSamplingSupported).toBe(true);
    const received = [];
    const sub = player.addListener('audioSampleUpdate', (sample) => received.push(sample));
    expect(() => player.setAudioSamplingEnabled(true)).not.toThrow();
    expect(native.command).toHaveBeenCalledWith('sample', 1);

    playerUpdate?.({
      state: 'sample',
      position: 0.25,
      duration: 1,
      width: 0,
      height: 0,
      samples: [0.5, 0.25],
    });
    expect(received).toEqual([{ channels: [{ frames: [0.5, 0.25] }], timestamp: 0.25 }]);
    sub.remove();

    await audio.setIsAudioActiveAsync(false);
    expect(() => player.play()).toThrow('Audio is inactive');
    await audio.setIsAudioActiveAsync(true);
    player.release();
  });

  it('manages preload cache lifecycle', async () => {
    await audio.preload({ uri: 'file:///one.m4a' });
    expect(await audio.getPreloadedSources()).toEqual(['file:///one.m4a']);
    await audio.clearPreloadedSource({ uri: 'file:///one.m4a' });
    expect(await audio.getPreloadedSources()).toEqual([]);
    await audio.preload({ uri: 'file:///two.m4a' });
    await audio.clearAllPreloadedSources();
    expect(await audio.getPreloadedSources()).toEqual([]);
  });
});
