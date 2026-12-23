import { Asset } from 'expo-asset';
import { Image } from 'expo-image';
import { AppState, Platform } from 'react-native';

import { CaseConditionError } from '../registry';

const icon = require('../../assets/app-icon.png');
const sample = require('../../assets/image/sample.png');
async function uriOf(asset: number) {
  const uri = (await Asset.fromModule(asset).downloadAsync()).localUri;
  if (!uri) throw new Error('没有取得样例文件');
  return uri;
}
function check(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}
async function reject(run: () => unknown) {
  try {
    await run();
  } catch {
    return;
  }
  throw new Error('未拒绝非法参数');
}

async function hashes(blur: boolean) {
  const uri = await uriOf(sample);
  const ref = await Image.loadAsync(uri);
  const isHarmony = String(Platform.OS) === 'harmony';
  try {
    if (blur) {
      const hash = await Image.generateBlurhashAsync(ref, [4, 3]);
      const uriHash = await Image.generateBlurhashAsync(
        uri,
        Platform.OS === 'android' ? [4, 3] : { width: 4, height: 3 }
      );
      check(hash && hash.length === 28 && hash === uriHash, '两种输入生成的 BlurHash 不一致');
      if (Platform.OS !== 'ios') {
        await reject(() => Image.generateBlurhashAsync(ref, [0, 3]));
      }
      if (isHarmony) {
        await reject(() => Image.generateBlurhashAsync(ref, [4, 10]));
      }
      const decoded = await Image.loadAsync({ blurhash: hash, width: 20, height: 12 });
      try {
        check(decoded.width === 20 && decoded.height === 12, 'BlurHash 解码尺寸错误');
      } finally {
        decoded.release();
      }
      return 'BlurHash 28 字符，解码 20 × 12，越界参数校验完成';
    }
    const hash = await Image.generateThumbhashAsync(ref);
    check(
      hash && atob(hash).length >= 5 && hash === (await Image.generateThumbhashAsync(uri)),
      '两种输入生成的 ThumbHash 不一致'
    );
    const decoded = await Image.loadAsync({ thumbhash: hash });
    try {
      check(decoded.width > decoded.height && decoded.height > 0, 'ThumbHash 宽高比错误');
    } finally {
      decoded.release();
    }
    return 'ThumbHash 生成、解码与宽高比校验通过';
  } finally {
    ref.release();
  }
}
async function roundtrip() {
  const prefix = 'roundtrip-' + Date.now();
  const uri = await uriOf(sample);
  const image = await Image.loadAsync(uri);
  const inputs = Platform.OS === 'android' ? [uri, image] : [uri, image, uri];
  try {
    for (const [index, input] of inputs.entries()) {
      const key = prefix + '-' + index;
      await Image.writeToCacheAsync(input, key);
      check(await Image.getCachePathAsync(key), '新键缺少磁盘条目');
      const loaded = await Image.readFromCacheAsync(key);
      check(loaded, '写入后未命中');
      try {
        check(loaded.width === 160 && loaded.height === 96, '缓存副本尺寸不符');
      } finally {
        loaded.release();
      }
    }
    check((await Image.readFromCacheAsync('missing-' + prefix)) === null, '缺失键应返回 null');
    return 'URI 和 ImageRef 写入后均读回 160 × 96';
  } finally {
    image.release();
  }
}
async function limits() {
  if (Platform.OS === 'android') {
    throw new CaseConditionError(
      'Image.configureCache 为 iOS / HarmonyOS 支持接口，Android 不适用。'
    );
  }
  const uri = await uriOf(sample);
  try {
    if (String(Platform.OS) === 'harmony') {
      for (const field of ['maxMemoryCount', 'maxMemoryCost', 'maxDiskSize']) {
        await reject(() => Image.configureCache({ [field]: -1 }));
      }
    }
    // readFromCacheAsync falls back to disk, including entries from earlier checks.
    check(await Image.clearDiskCache(), '磁盘清理失败');
    check(await Image.clearMemoryCache(), '内存清理失败');
    Image.configureCache({ maxMemoryCount: 1, maxMemoryCost: 0 });
    check(await Image.prefetch(uri, 'memory'), '内存预取失败');
    const hit = await Image.readFromCacheAsync(uri);
    check(hit, '内存未命中');
    hit.release();
    check(await Image.prefetch(await uriOf(icon), 'memory'), '第二次缓存写入失败');
    check(!(await Image.readFromCacheAsync(uri)), '未淘汰旧条目');
    Image.configureCache({ maxMemoryCost: 1 });
    check(await Image.prefetch(uri, 'memory'), '小容量预取失败');
    check(!(await Image.readFromCacheAsync(uri)), '超出内存上限仍然命中');
    const key = 'disk-capacity-' + Date.now();
    Image.configureCache({ maxDiskSize: 1 });
    await Image.writeToCacheAsync(uri, key);
    if (Platform.OS === 'ios' && (await Image.getCachePathAsync(key))) {
      // SDImageCache schedules disk eviction when the app enters the background.
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => {
          subscription.remove();
          reject(
            new CaseConditionError('iOS 需要在设置磁盘上限后切到后台再返回，以触发磁盘清理。')
          );
        }, 12000);
        const subscription = AppState.addEventListener('change', (state) => {
          if (state === 'background') {
            subscription.remove();
            clearTimeout(timer);
            resolve();
          }
        });
      });
      for (let i = 0; i < 30 && (await Image.getCachePathAsync(key)); i++) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }
    check(!(await Image.getCachePathAsync(key)), '磁盘上限无效');
    return '计数、内存、磁盘限制和负数校验通过';
  } finally {
    Image.configureCache({ maxMemoryCount: 0, maxMemoryCost: 0, maxDiskSize: 0 });
    await Image.clearMemoryCache();
  }
}
async function clear() {
  const uri =
    Platform.OS === 'android'
      ? 'https://reactnative.dev/img/tiny_logo.png'
      : await uriOf(sample);
  check(await Image.prefetch(uri, 'memory-disk'), '预取失败');
  check(await Image.clearDiskCache(), '磁盘清理失败');
  check(!(await Image.getCachePathAsync(uri)), '清理后磁盘仍命中');
  const cached = await Image.readFromCacheAsync(uri);
  check(cached, '清理磁盘不应清除内存');
  try {
    const expectedWidth = Platform.OS === 'android' ? cached.width : 160;
    check(await Image.clearMemoryCache(), '内存清理失败');
    if (Platform.OS === 'android') {
      cached.release();
      check(!(await Image.readFromCacheAsync(uri)), '内存清理后仍命中');
    } else {
      check(!(await Image.readFromCacheAsync(uri)), '内存清理后仍命中');
      check(cached.width === expectedWidth, '清理后活动引用失效');
    }
  } finally {
    if (Platform.OS !== 'android') {
      cached.release();
    }
  }
  return '磁盘、内存分别清理成功';
}
const cases: [string, string, () => Promise<string>][] = [
  [
    'F-08-004',
    '图像缩放、清理与释放',
    async () => {
      const ref = await Image.loadAsync(sample, { maxWidth: 80, maxHeight: 48 });
      try {
        await Image.clearMemoryCache();
        await Image.clearDiskCache();
        check(ref.width === 80 && ref.height === 48, '下采样尺寸不符');
        check(!!(await Image.generateThumbhashAsync(ref)), '活动引用已失效');
      } finally {
        ref.release();
      }
      if (String(Platform.OS) === 'harmony') {
        await reject(() => Image.generateThumbhashAsync(ref));
      }
      return '下采样 80 × 48 且已释放引用';
    },
  ],
  [
    'F-09-002',
    '单张及批量预取',
    async () => {
      const uri =
        Platform.OS === 'android'
          ? 'https://reactnative.dev/img/tiny_logo.png'
          : await uriOf(sample);
      const second =
        Platform.OS === 'android'
          ? 'https://picsum.photos/id/237/200/200'
          : await uriOf(icon);
      check(await Image.prefetch(uri, 'disk'), '单张预取失败');
      check(
        await Image.prefetch([uri, second], { cachePolicy: 'disk' }),
        '批量预取失败'
      );
      return '两种预取重载均成功';
    },
  ],
  [
    'F-09-003',
    '磁盘路径命中与缺失',
    async () => {
      const key = 'image-path-' + Date.now();
      check((await Image.getCachePathAsync(key)) === null, '新键误命中');
      await Image.writeToCacheAsync(await uriOf(sample), key);
      check(!!(await Image.getCachePathAsync(key)), '写入后无缓存路径');
      return '首次 miss，写入后命中';
    },
  ],
  ['F-09-004', '缓存写入和读回', roundtrip],
  ['F-09-005', '独立清理磁盘与内存', clear],
  [
    'F-09-006',
    Platform.OS === 'ios' ? '缓存淘汰（请切到后台再返回）' : '缓存边界与淘汰策略',
    limits,
  ],
  ['F-10-001', 'BlurHash 编解码及边界', () => hashes(true)],
  ['F-10-002', 'ThumbHash 编解码及比例', () => hashes(false)],
];
export const imageChecks = cases.map(([code, name, run]) => ({
  key: 'expo-image',
  code,
  item: { name, run, expected: '核对本地样例和返回值，视觉结果需要单独检查' },
}));
