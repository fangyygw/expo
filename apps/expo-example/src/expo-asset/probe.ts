import { Asset } from 'expo-asset';
import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { assertResult } from '../validation/publicTypes';
import appIconPng from '../../assets/app-icon.png';
import samplePng from '../../assets/image/sample.png';

export const fixtures = [
  { moduleId: samplePng, name: 'sample', label: 'sample.png', width: 160, height: 96 },
  { moduleId: appIconPng, name: 'app-icon', label: 'app-icon.png', width: 1024, height: 1024 },
] as const;

export type AssetFixture = (typeof fixtures)[number];

export const DATA_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAIUlEQVR4nGNgqPqPFRnhQAyjGmijYe1/rMgIBxrVQBMNACwnq5B/RKxhAAAAAElFTkSuQmCC';
export const DATA_PNG_URI = 'data:image/png;base64,' + DATA_PNG_BASE64;
export const DATA_PNG_MD5 = '1f117e18d302cebcf4af4b09a281e906';
export const DATA_TEXT_URI = 'data:text/plain;charset=utf-8,expo-asset%20%E6%B5%8B%E8%AF%95';

export function prepareStringPngUri(): string {
  if (Platform.OS !== 'android') {
    return DATA_PNG_URI;
  }
  const file = new File(Paths.cache, 'expo-asset-inline-16x16.png');
  file.create({ overwrite: true });
  file.write(DATA_PNG_BASE64, { encoding: 'base64' });
  return file.uri;
}

export async function downloadWithCache(fixture: AssetFixture) {
  const asset = Asset.fromModule(fixture.moduleId);
  const [concurrentA, concurrentB] = await Promise.all([
    asset.downloadAsync(),
    asset.downloadAsync(),
  ]);
  const firstUri = asset.localUri;
  const repeated = await asset.downloadAsync();
  assertResult(
    concurrentA === asset &&
      concurrentB === asset &&
      repeated === asset &&
      asset.downloaded &&
      typeof firstUri === 'string' &&
      firstUri.length > 0 &&
      asset.localUri === firstUri,
    '并发或重复 downloadAsync 未返回原实例，或本地缓存 URI 不一致。'
  );
  return { asset, firstUri };
}

export async function loadAssetBatch(items: readonly AssetFixture[]) {
  const assets = await Asset.loadAsync(items.map(({ moduleId }) => moduleId));
  assertResult(assets.length === items.length, '批量加载返回的资源数量不符。');
  return items.map((fixture, index) => {
    const asset = assets[index];
    assertResult(
      asset?.downloaded &&
        asset.localUri &&
        asset.name === fixture.name &&
        asset.width === fixture.width &&
        asset.height === fixture.height,
      fixture.label + ' 的顺序、尺寸或缓存结果不符。'
    );
    return { fixture, asset, uri: asset.localUri };
  });
}

export function checkUnknownModule() {
  const missingId = Number.MAX_SAFE_INTEGER;
  try {
    Asset.fromModule(missingId);
  } catch (error) {
    assertResult(
      error instanceof Error &&
        error.message.includes(String(missingId)) &&
        error.message.includes('missing from the asset registry'),
      '未注册资源的错误信息不符。'
    );
    return error.message;
  }
  throw new Error('fromModule 未拒绝未注册的资源 ID。');
}

export async function checkInvalidUri() {
  const invalidAsset = new Asset({
    name: 'bad-uri',
    type: 'png',
    hash: null,
    uri: 'unsupported://expo-asset-invalid',
  });
  try {
    await invalidAsset.downloadAsync();
  } catch (error) {
    assertResult(
      error instanceof Error && error.message.length > 0,
      '不支持的 URI 未返回有效错误信息。'
    );
    return error.message;
  }
  throw new Error('downloadAsync 未拒绝不支持的 URI 协议。');
}

export async function checkInvalidMd5Format() {
  const invalidAsset = new Asset({
    name: 'bad-md5',
    type: 'png',
    hash: 'not-an-md5',
    uri: DATA_PNG_URI,
  });
  try {
    await invalidAsset.downloadAsync();
  } catch (error) {
    assertResult(
      error instanceof Error && error.message.length > 0,
      '非法 MD5 格式未返回有效错误信息。'
    );
    return error.message;
  }
  throw new Error('downloadAsync 未拒绝非法 MD5 格式。');
}
