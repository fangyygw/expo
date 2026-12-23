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
    if (isHarmony && !access.canAskAgain) {
      throw new CaseConditionError(
        '当前包未获图库访问权限，系统不能再次询问。请检查系统授权、签名 Profile 和 READ_IMAGEVIDEO、WRITE_IMAGEVIDEO 声明。使用具备授权的 Profile 时可设置 EXPO_EXAMPLE_MEDIA_LIBRARY_PROFILE=1 重新构建示例。'
      );
    }
    throw new CaseConditionError('请先在权限用例或系统设置中允许照片访问。');
  }
  return access;
}

export async function requireAlbumAccess() {
  const access = await requireReadAccess();
  // MediaLibraryNext checks for full access on iOS before Album.getAll/get/create/delete.
  if (Platform.OS === 'ios' && access.accessPrivileges !== 'all') {
    throw new CaseConditionError(
      'iOS 的相册管理接口要求完整照片访问权限。当前仅能访问所选照片，可以继续验证单张照片和查询用例。'
    );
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

type RemoveFixture = (operation: () => Promise<unknown>) => Promise<void>;

function cancelledByUser(error: unknown) {
  return (
    getErrorCode(error) === 'ERR_MEDIA_LIBRARY_CANCELED' ||
    (Platform.OS === 'ios' && /PHPhotosErrorDomain[^0-9]*3072\b/.test(String(error)))
  );
}

// An explicit delete can show a system confirmation. Once the request starts,
// cleanup must never issue a second one, even if it fails or the user cancels.
async function withCleanup<T>(
  run: (remove: RemoveFixture) => Promise<T>,
  cleanup: () => Promise<unknown>
): Promise<T> {
  let requested = false;
  const remove: RemoveFixture = async (operation) => {
    if (requested) throw new Error('当前测试素材已请求删除。');
    requested = true;
    await operation();
  };
  try {
    const result = await run(remove);
    if (!requested) await remove(cleanup);
    return result;
  } catch (error) {
    if (cancelledByUser(error)) {
      throw new CaseConditionError('系统操作已取消，不会重复请求删除。测试素材可能仍保留在相册中。');
    }
    if (!requested) {
      try {
        await remove(cleanup);
      } catch (cleanupError) {
        throw new Error(`${String(error)}。测试素材未确认清理，${String(cleanupError)}`);
      }
    }
    throw error;
  }
}

export async function withSample<T>(run: (asset: Asset, remove: RemoveFixture) => Promise<T>) {
  await requireReadAccess();
  let asset: Asset;
  try {
    asset = await Asset.create(await sampleUri());
  } catch (error) {
    if (cancelledByUser(error)) {
      throw new CaseConditionError('用户取消了系统保存确认弹窗，未创建测试图片。');
    }
    throw error;
  }
  return withCleanup((remove) => run(asset, remove), () => asset.delete());
}

export async function sampleUri() {
  const { localUri } = await BundledAsset.fromModule(sample).downloadAsync();
  assertResult(localUri, '内置 PNG 未下载到本地。');
  return localUri;
}

export async function withAlbum(
  run: (album: Album, title: string, remove: RemoveFixture) => Promise<string>
) {
  if (isHarmony || typeof Album.create !== 'function') {
    throw new CaseConditionError(
      'HarmonyOS 公开 PhotoAccessHelper 不支持三方应用创建或删除用户相册（仅系统应用可用），本用例条件不满足。'
    );
  }
  await requireAlbumAccess();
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
  return withCleanup((remove) => run(album, title, remove), () => Album.delete([album], true));
}

export async function waitForMediaEvent(readCount: () => number) {
  for (let tick = 0; tick < 30 && readCount() === 0; tick++) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assertResult(readCount() > 0, '保存样例后 3 秒内没有收到媒体变更事件。');
}
