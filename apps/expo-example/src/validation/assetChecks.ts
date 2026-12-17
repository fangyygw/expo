import type { Asset, AssetDescriptor } from 'expo-asset';

import { assertResult, feature, type PublicItem } from './publicTypes';

export function assetPreviewUris(assets: readonly Asset[]) {
  return assets.flatMap((asset) => {
    const uri = asset.localUri || asset.uri;
    return uri ? [uri] : [];
  });
}

export function checkLoadedAssets(assets: unknown, input: unknown): asserts assets is Asset[] {
  const count = Array.isArray(input) ? input.length : 1;
  assertResult(
    Array.isArray(assets) &&
      assets.length === count &&
      assets.every(
        (asset) =>
          asset?.downloaded === true &&
          typeof asset.localUri === 'string' &&
          asset.localUri.length > 0
      ),
    '加载结果的数量、下载状态或本地 URI 不符。'
  );
}

export function checkAssetDescriptor(asset: Asset, descriptor: Partial<AssetDescriptor>) {
  for (const key of ['name', 'type', 'uri', 'width', 'height', 'hash'] as const) {
    if (descriptor[key] !== undefined) {
      assertResult(asset[key] === descriptor[key], '返回的 ' + key + ' 与传入描述不符。');
    }
  }
}

export function checkAssetProperty(item: PublicItem, value: unknown) {
  const key = feature(item);
  switch (key) {
    case 'downloaded':
      assertResult(value === true, '下载后 downloaded 应为 true。');
      return;
    case 'hash':
      assertResult(value === '8d1786e42524ac1818a94a7ea0a821cc', 'sample.png 的 MD5 不符。');
      return;
    case 'width':
    case 'height':
      assertResult(value === (key === 'width' ? 160 : 96), 'sample.png 的尺寸不符。');
      return;
    case 'name':
    case 'type':
      assertResult(value === (key === 'name' ? 'sample' : 'png'), '资源名称或类型不符。');
      return;
    case 'uri':
    case 'localUri':
      assertResult(typeof value === 'string' && value.length > 0, '资源 URI 为空。');
      return;
  }
}
