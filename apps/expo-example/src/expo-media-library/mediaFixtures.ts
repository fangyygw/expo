import { Asset as BundledAsset } from 'expo-asset';
import { Album, Asset, getPermissionsAsync, type PermissionResponse } from 'expo-media-library';

import { CaseConditionError } from '../registry';
import { assertResult } from '../validation/publicTypes';

const sample = require('../../assets/image/sample.png');

export function permissionSummary(value: PermissionResponse) {
  assertResult(
    ['granted', 'denied', 'undetermined'].includes(value.status) &&
      value.granted === (value.status === 'granted') &&
      typeof value.canAskAgain === 'boolean',
    '权限字段不一致：' + JSON.stringify(value)
  );
  return JSON.stringify(value);
}

export async function requireReadAccess() {
  const access = await getPermissionsAsync(false, ['photo']);
  if (!access.granted) {
    throw new CaseConditionError('请先在权限用例或系统设置中允许照片访问。');
  }
}

export async function findReadableAlbum() {
  const [first] = await Album.getAll();
  if (!first) throw new CaseConditionError('至少需要一个可见相册。');
  return first;
}

export async function withSample<T>(run: (asset: Asset, deleted: () => void) => Promise<T>) {
  await requireReadAccess();
  const asset = await Asset.create(await sampleUri());
  let deleted = false;
  try {
    return await run(asset, () => { deleted = true; });
  } finally {
    if (!deleted) await asset.delete();
  }
}

export async function sampleUri() {
  const { localUri } = await BundledAsset.fromModule(sample).downloadAsync();
  assertResult(localUri, '内置 PNG 未下载到本地。');
  return localUri;
}

export async function withAlbum(
  run: (album: Album, title: string, deleted: () => void) => Promise<string>
) {
  if (typeof Album.create !== 'function') {
    throw new CaseConditionError('当前原生模块未提供 Album.create，无法准备临时相册。');
  }
  await requireReadAccess();
  const title = 'ExpoDemo-' + Date.now();
  const album = await Album.create(title, [await sampleUri()]);
  let deleted = false;
  try {
    return await run(album, title, () => { deleted = true; });
  } finally {
    if (!deleted) await Album.delete([album], true);
  }
}

export async function waitForMediaEvent(readCount: () => number) {
  for (let tick = 0; tick < 30 && readCount() === 0; tick++) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assertResult(readCount() > 0, '保存样例后 3 秒内没有收到媒体变更事件。');
}
