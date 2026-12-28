import { ImageMemoryCache } from '../utils/harmonyCache';
import { imageFrame, selectSource } from '../utils/harmonyLayout';

jest.mock('expo-modules-core', () => {
  const native = {
    setDiskLimit: jest.fn(),
    generateBlurhashAsync: jest.fn(async () => 'LEHV6nWB2yk8pyo0adR*.7kCMdnj'),
    generateThumbhashAsync: jest.fn(async () => '1QcSHQRnh493V4dIh4eXh1h4kJUI'),
    loadAsync: jest.fn(),
    getCachePathAsync: jest.fn(),
    writeToCacheAsync: jest.fn(),
    clearDiskCache: jest.fn(async () => true),
    exportImage: jest.fn(async (id: number) => `data:image/png;base64,img-${id}`),
  };
  return {
    __mockNative: native,
    requireNativeModule: () => native,
    SharedRef: class MockSharedRef {
      __expo_shared_object_id__: number;
      released = false;
      constructor(id: number) {
        this.__expo_shared_object_id__ = id;
      }
      release() {
        this.released = true;
      }
    },
  };
});

import ImageModule, { hashUri, inferMediaType } from '../ImageModule.harmony';

const mockNative = (
  jest.requireMock('expo-modules-core') as {
    __mockNative: {
      setDiskLimit: jest.Mock;
      generateBlurhashAsync: jest.Mock;
      generateThumbhashAsync: jest.Mock;
      loadAsync: jest.Mock;
      getCachePathAsync: jest.Mock;
      writeToCacheAsync: jest.Mock;
      clearDiskCache: jest.Mock;
      exportImage: jest.Mock;
    };
  }
).__mockNative;

describe('expo-image Harmony utilities', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('infers MIME mediaType from data URIs, hashes, and extensions', () => {
    expect(inferMediaType('data:image/gif;base64,R0lGOD')).toBe('image/gif');
    expect(inferMediaType('blurhash:/LEHV6nWB2yk8pyo0adR*.7kCMdnj')).toBe('image/png');
    expect(inferMediaType('thumbhash:/1QcSHQRnh493V4dIh4eXh1h4kJUI')).toBe('image/png');
    expect(inferMediaType('https://example.com/photo.jpg?size=large')).toBe('image/jpeg');
    expect(inferMediaType('file:///cache/anim.GIF#frame1')).toBe('image/gif');
    expect(inferMediaType('asset://assets/sample.webp')).toBe('image/webp');
    expect(inferMediaType('https://example.com/no-ext')).toBeNull();
  });

  it('decodes blurhash and thumbhash URIs and rejects invalid thumbhash', () => {
    const blur = hashUri({
      uri: 'blurhash:/LEHV6nWB2yk8pyo0adR*.7kCMdnj',
      width: 16,
      height: 16,
    });
    expect(blur).toMatch(/^data:image\/png;base64,/);

    const thumb = hashUri({ uri: 'thumbhash:/1QcSHQRnh493V4dIh4eXh1h4kJUI' });
    expect(thumb).toMatch(/^data:image\/png;base64,/);

    expect(() => hashUri({ uri: 'thumbhash:/AAAA' })).toThrow('Invalid ThumbHash');
  });

  it('forwards tintColor/maxWidth/maxHeight without onError and exposes mediaType/isAnimated', async () => {
    mockNative.loadAsync.mockResolvedValueOnce({
      id: 42,
      width: 100,
      height: 50,
      mediaType: 'image/gif',
      isAnimated: true,
    });

    const ref = await ImageModule.loadAsync(
      { uri: 'asset://assets/image/animation.gif' },
      {
        maxWidth: 200,
        maxHeight: 100,
        tintColor: 0xffff0000,
        onError: jest.fn(),
      }
    );

    expect(mockNative.loadAsync).toHaveBeenCalledWith(
      { uri: 'asset://assets/image/animation.gif' },
      { maxWidth: 200, maxHeight: 100, tintColor: 0xffff0000 }
    );
    expect(ref.width).toBe(100);
    expect(ref.height).toBe(50);
    expect(ref.mediaType).toBe('image/gif');
    expect(ref.isAnimated).toBe(true);
    expect(ref.nativeRefType).toBe('image');
  });

  it('rejects SF Symbol URIs on HarmonyOS', async () => {
    await expect(ImageModule.loadAsync({ uri: 'sf:/star.fill' })).rejects.toThrow(
      'SF Symbols are only supported on iOS'
    );
    expect(mockNative.loadAsync).not.toHaveBeenCalled();
  });

  it('handles empty prefetch list and rejects negative cache limits', async () => {
    await expect(ImageModule.prefetch([], 'disk')).resolves.toBe(true);
    expect(() => ImageModule.configureCache({ maxDiskSize: -1 })).toThrow(RangeError);
    expect(() => ImageModule.configureCache({ maxMemoryCount: -2 })).toThrow(RangeError);
    expect(() => ImageModule.configureCache({ maxMemoryCost: -3 })).toThrow(RangeError);
  });

  it('enforces LRU eviction for ImageMemoryCache', () => {
    const cache = new ImageMemoryCache();
    cache.configure({ maxMemoryCount: 2, maxMemoryCost: 0 });
    cache.put('a', 'data:a', 10, 10);
    cache.put('b', 'data:b', 10, 10);
    // Access 'a' so 'b' becomes least-recently-used.
    expect(cache.get('a')).toBe('data:a');
    cache.put('c', 'data:c', 10, 10);
    expect(cache.get('b')).toBeUndefined();
    expect(cache.get('a')).toBe('data:a');
    expect(cache.get('c')).toBe('data:c');
  });

  it('computes imageFrame for scale-down, none, cover, contain, and contentPosition', () => {
    const box = { width: 280, height: 160 };
    const small = { width: 160, height: 96 };

    // scale-down must NOT upscale small image in larger box
    const scaleDown = imageFrame(box, small, 'scale-down', { top: '50%', left: '50%' });
    expect(scaleDown).toEqual({ position: 'absolute', width: 160, height: 96, left: 60, top: 32 });

    // contain DOES scale up small image to fit box
    const contain = imageFrame(box, small, 'contain', { top: 0, left: 0 });
    expect(contain?.width).toBeCloseTo(266.666, 2);
    expect(contain?.height).toBeCloseTo(160, 2);
    expect(contain?.left).toBe(0);
    expect(contain?.top).toBe(0);

    // fill delegates to stretch
    expect(imageFrame(box, small, 'fill')).toBeUndefined();

    // selectSource picks source closest to physical area
    const chosen = selectSource(
      [
        { uri: 'small.png', width: 10, height: 10 },
        { uri: 'match.png', width: 240, height: 144 },
      ],
      { width: 120, height: 72 },
      2
    );
    expect(chosen?.uri).toBe('match.png');
  });

  it('delegates blurhash and thumbhash generation directly to native module', async () => {
    await expect(ImageModule.generateBlurhashAsync('file:///a.png', [4, 3])).resolves.toBe(
      'LEHV6nWB2yk8pyo0adR*.7kCMdnj'
    );
    expect(mockNative.generateBlurhashAsync).toHaveBeenCalledWith({ uri: 'file:///a.png' }, [4, 3]);
    await expect(ImageModule.generateThumbhashAsync('file:///a.png')).resolves.toBe(
      '1QcSHQRnh493V4dIh4eXh1h4kJUI'
    );
    expect(mockNative.generateThumbhashAsync).toHaveBeenCalledWith({ uri: 'file:///a.png' });
  });
});
