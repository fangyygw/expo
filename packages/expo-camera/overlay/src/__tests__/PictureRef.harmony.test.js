jest.mock('react-native',()=>({findNodeHandle:jest.fn(),Platform:{OS:'harmony'}}));
const mockRelease = jest.fn();
const mockImages = { renderAsync: jest.fn(), saveAsync: jest.fn() };
const mockStorage = {
  cacheDirectory: 'file:///cache',
  delete: jest.fn(),
  readRange: jest.fn(),
  write: jest.fn(),
};
jest.mock('expo-modules-core', () => ({
  Platform: { OS: 'harmony' },
  SharedRef: class {
    constructor(id) {
      this.__expo_shared_object_id__ = id;
    }
    release() {
      mockRelease(this.__expo_shared_object_id__);
      delete this.__expo_shared_object_id__;
    }
  },
  CodedError: class extends Error {
    constructor(code, message) {
      super(message);
      this.code = code;
    }
  },
  requireNativeModule: (name) => {
    if (name === 'ExpoImageManipulator') return mockImages;
    if (name === 'FileSystem') return mockStorage;
    throw new Error(name);
  },
}));
jest.mock('../ExpoCameraManager', () => ({}));
jest.mock('../ExpoCamera', () => ({}));
const CameraView = require('../CameraView').default;
const { PictureRef } = require('../PictureRef.harmony');
const { Platform, SharedRef } = require('expo-modules-core');
const source = { uri: 'file:///cache/camera-123.jpg', width: 320, height: 180 };
const saved = { uri: 'file:///cache/saved.jpeg', width: 320, height: 180 };
let view;
beforeEach(() => {
  jest.resetAllMocks();
  process.env.EXPO_OS = 'harmony';
  Platform.OS = 'harmony';
  view = new CameraView({});
  view._cameraRef.current = { takePicture: jest.fn().mockResolvedValue(source) };
  mockImages.renderAsync.mockResolvedValue({ id: 7, width: 320, height: 180 });
  mockImages.saveAsync.mockResolvedValue(saved);
});

it('makes a shared image from the completed camera file without leaking fast-mode callbacks', async () => {
  const options = { pictureRef: true, onPictureSaved: jest.fn(), quality: 0.9 };
  const ref = await view.takePictureAsync(options);
  expect(ref).toBeInstanceOf(PictureRef);
  expect(ref).toBeInstanceOf(SharedRef);
  expect(ref).toMatchObject({
    width: 320,
    height: 180,
    nativeRefType: 'image',
    __expo_shared_object_id__: 7,
  });
  expect(view._cameraRef.current.takePicture).toHaveBeenCalledWith({
    pictureRef: true,
    quality: 0.9,
    base64: false,
  });
  expect(options.id).toBeUndefined();
  expect(mockImages.renderAsync).toHaveBeenCalledWith({ uri: source.uri }, []);
  expect(mockStorage.delete).toHaveBeenCalledWith(source.uri, false);
  expect(await ref.savePictureAsync({ quality: 0.7, base64: true })).toEqual(saved);
  expect(mockImages.saveAsync).toHaveBeenCalledWith(7, {
    compress: 0.7,
    format: 'jpeg',
    base64: true,
  });
  ref.release();
  ref.release();
  expect(mockRelease.mock.calls).toEqual([[7]]);
  expect(mockStorage.delete).toHaveBeenCalledTimes(1);
  await expect(ref.savePictureAsync()).rejects.toMatchObject({
    code: 'ERR_CAMERA_PICTURE_RELEASED',
  });
});

it('retains one native handle until all pending encodes settle, even on failure', async () => {
  const ref = await view.takePictureAsync({ pictureRef: true });
  let resolveFirst;
  mockImages.saveAsync
    .mockReturnValueOnce(new Promise((resolve) => (resolveFirst = resolve)))
    .mockRejectedValueOnce(new Error('write failed'));
  const first = ref.savePictureAsync();
  const second = ref.savePictureAsync();
  ref.release();
  await expect(second).rejects.toThrow('write failed');
  expect(mockRelease).not.toHaveBeenCalled();
  await expect(ref.savePictureAsync()).rejects.toThrow('released');
  resolveFirst(saved);
  await expect(first).resolves.toEqual(saved);
  expect(mockRelease.mock.calls).toEqual([[7]]);
});

it('cleans failed camera decodes, never deletes external input and rejects invalid quality', async () => {
  mockImages.renderAsync.mockRejectedValueOnce(new Error('decode failed'));
  await expect(view.takePictureAsync({ pictureRef: true })).rejects.toThrow('decode failed');
  expect(mockStorage.delete).toHaveBeenCalledWith(source.uri, false);
  view._cameraRef.current.takePicture.mockResolvedValueOnce({
    ...source,
    uri: 'file:///documents/keep.jpg',
  });
  const ref = await view.takePictureAsync({ pictureRef: true });
  expect(mockStorage.delete).toHaveBeenCalledTimes(1);
  await expect(ref.savePictureAsync({ quality: NaN })).rejects.toThrow(RangeError);
  await expect(ref.savePictureAsync({ quality: 1.1 })).rejects.toThrow(RangeError);
  expect(mockImages.saveAsync).not.toHaveBeenCalled();
  ref.release();
});

it.each([true, false])(
  'writes matching JPEG/XMP data and preserves compressed bytes, JFIF %s',
  async (jfif) => {
    const ref = await view.takePictureAsync({ pictureRef: true });
    const bytes = Buffer.concat([
      Buffer.from([255, 216]),
      jfif ? Buffer.from([255, 224, 0, 16, ...new Array(14).fill(0)]) : Buffer.alloc(0),
      Buffer.from([255, 219, 0, 8, 1, 2, 3, 4, 5, 6, 255, 217]),
    ]);
    mockStorage.readRange.mockReturnValue([...bytes]);
    mockImages.saveAsync.mockResolvedValue({ ...saved, base64: bytes.toString('base64') });
    const result = await ref.savePictureAsync({
      metadata: { Artist: '苹果 & Expo' },
      base64: true,
    });
    expect(mockStorage.write).toHaveBeenCalledWith(saved.uri, result.base64, 'base64', false);
    const after = Buffer.from(result.base64, 'base64');
    const offset = jfif ? 20 : 2;
    expect(after.readUInt16BE(offset)).toBe(0xffe1);
    expect(after.toString()).toContain('<tiff:Artist>苹果 &amp; Expo</tiff:Artist>');
    const end = offset + 2 + after.readUInt16BE(offset + 2);
    expect(Buffer.concat([after.subarray(0, offset), after.subarray(end)])).toEqual(bytes);
    ref.release();
  }
);

it('cleans the new output if a metadata write fails', async () => {
  const ref = await view.takePictureAsync({ pictureRef: true });
  mockStorage.readRange.mockReturnValue([255, 216, 255, 219, 0, 8]);
  mockImages.saveAsync.mockResolvedValue({ ...saved, base64: '/9j/2wAI' });
  mockStorage.write.mockImplementation(() => {
    throw new Error('disk full');
  });
  await expect(ref.savePictureAsync({ metadata: { Artist: 'Expo' } })).rejects.toThrow('disk full');
  expect(mockStorage.delete.mock.calls).toEqual([
    [source.uri, false],
    [saved.uri, false],
  ]);
  ref.release();
});

it('keeps plain capture and the existing iOS native reference path intact', async () => {
  expect(await view.takePictureAsync()).toBe(source);
  process.env.EXPO_OS = 'ios';
  Platform.OS = 'ios';
  const nativeRef = { width: 56, height: 78 };
  view._cameraRef.current.takePictureRef = jest.fn().mockResolvedValue(nativeRef);
  expect(await view.takePictureAsync({ pictureRef: true })).toBe(nativeRef);
  expect(mockImages.renderAsync).not.toHaveBeenCalled();
  expect(mockStorage.delete).not.toHaveBeenCalled();
});
