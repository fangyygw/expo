import { Asset as BundledAsset } from 'expo-asset';
import { Album, Asset, getPermissionsAsync, type PermissionResponse } from 'expo-media-library';
import { Platform } from 'react-native';

import { CaseConditionError } from '../registry';
import { assertResult } from '../validation/publicTypes';

const sample = require('../../assets/image/sample.png');

export const isHarmony = String(Platform.OS) === 'harmony';

export function getErrorCode(error: unknown): string | undefined {
  if (error && typeof error === 'object' && 'code' in error && typeof error.code === 'string') {
    return error.code;
  }
  return undefined;
}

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
  if (!first) {
    throw new CaseConditionError(
      isHarmony
        ? '至少需要一个可见用户相册，请先在系统「图库」中手动创建一个用户相册。'
        : '至少需要一个可见相册。'
    );
  }
  return first;
}

export async function withSample<T>(run: (asset: Asset, deleted: () => void) => Promise<T>) {
  await requireReadAccess();
  let asset: Asset;
  try {
    asset = await Asset.create(await sampleUri());
  } catch (error) {
    if (getErrorCode(error) === 'ERR_MEDIA_LIBRARY_CANCELED') {
      throw new CaseConditionError('用户取消了系统保存确认弹窗，未创建测试图片。');
    }
    throw error;
  }
  let deleted = false;
  let result: T | undefined;
  let runError: unknown;
  let hasRunError = false;
  try {
    result = await run(asset, () => {
      deleted = true;
    });
  } catch (error) {
    runError = error;
    hasRunError = true;
  }
  if (!deleted) {
    try {
      await asset.delete();
    } catch (cleanupError) {
      if (!hasRunError) {
        throw cleanupError;
      }
    }
  }
  if (hasRunError) {
    throw runError;
  }
  return result as T;
}

export async function sampleUri() {
  const { localUri } = await BundledAsset.fromModule(sample).downloadAsync();
  assertResult(localUri, '内置 PNG 未下载到本地。');
  return localUri;
}

export async function withAlbum(
  run: (album: Album, title: string, deleted: () => void) => Promise<string>
) {
  if (isHarmony || typeof Album.create !== 'function') {
    throw new CaseConditionError(
      'HarmonyOS 公开 PhotoAccessHelper 不支持三方应用创建或删除用户相册（仅系统应用可用），本用例条件不满足。'
    );
  }
  await requireReadAccess();
  const title = 'ExpoDemo-' + Date.now();
  let album: Album;
  try {
    album = await Album.create(title, [await sampleUri()]);
  } catch (error) {
    if (getErrorCode(error) === 'ERR_UNAVAILABLE') {
      throw new CaseConditionError('当前平台不支持创建用户相册（Album.create 不可用）。');
    }
    throw error;
  }
  let deleted = false;
  try {
    return await run(album, title, () => {
      deleted = true;
    });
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
