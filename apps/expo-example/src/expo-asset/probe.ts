import { Asset } from 'expo-asset';

import { assertResult } from '../validation/publicTypes';
import appIconPng from '../../assets/app-icon.png';
import samplePng from '../../assets/image/sample.png';

export const fixtures = [
  { moduleId: samplePng, name: 'sample', label: 'sample.png', width: 160, height: 96 },
  { moduleId: appIconPng, name: 'app-icon', label: 'app-icon.png', width: 1024, height: 1024 },
] as const;

export type AssetFixture = (typeof fixtures)[number];

export async function downloadWithCache(fixture: AssetFixture) {
  const asset = Asset.fromModule(fixture.moduleId);
  const result = await asset.downloadAsync();
  const firstUri = asset.localUri;
  const repeated = await asset.downloadAsync();
  assertResult(
    result === asset &&
      repeated === asset &&
      asset.downloaded &&
      firstUri &&
      asset.localUri === firstUri,
    'downloadAsync 未返回原实例或重复调用后的本地 URI 不一致。'
  );
  return { asset, firstUri };
}

export async function loadAssetBatch(fixtures: readonly AssetFixture[]) {
  const assets = await Asset.loadAsync(fixtures.map(({ moduleId }) => moduleId));
  assertResult(assets.length === fixtures.length, '批量加载返回的资源数量不符。');
  return fixtures.map((fixture, index) => {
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
