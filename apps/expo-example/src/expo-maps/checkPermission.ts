import type { getPermissionsAsync } from 'expo-maps';

import { assertResult } from '../validation/publicTypes';

export function checkPermission(permission: Awaited<ReturnType<typeof getPermissionsAsync>>) {
  const { status, granted, canAskAgain } = permission;
  assertResult(['granted', 'denied', 'undetermined'].includes(status), '定位权限状态异常');
  assertResult(granted === (status === 'granted'), 'granted 与 status 不一致');
  assertResult(typeof canAskAgain === 'boolean', 'canAskAgain 不是布尔值');
  return `status：${status}\ngranted：${granted}\ncanAskAgain：${canAskAgain}`;
}
