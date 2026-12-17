import * as Brightness from 'expo-brightness';
import { Platform } from 'react-native';

import { CaseConditionError } from '../registry';

export function checkLevel(value: number) {
  if (!Number.isFinite(value) || value < 0 || value > 1) throw new Error('亮度必须在 0–1 之间。');
}

export function requireNear(value: number, expected: number) {
  checkLevel(value);
  if (Math.abs(value - expected) > 0.05)
    throw new Error(`亮度读回 ${value}，预期接近 ${expected}。`);
}

export function permissionSummary({
  status,
  granted,
  canAskAgain,
  expires,
}: Brightness.PermissionResponse) {
  if (
    !Object.values(Brightness.PermissionStatus).includes(status) ||
    granted !== (status === 'granted') ||
    typeof canAskAgain !== 'boolean' ||
    (expires !== 'never' && !Number.isFinite(Number(expires)))
  ) {
    throw new Error('权限字段不一致。');
  }
  return `status=${status}，granted=${granted}，canAskAgain=${canAskAgain}，expires=${expires}`;
}

export async function withWindowBrightness<T>(action: (old: number) => Promise<T>) {
  const old = await Brightness.getBrightnessAsync();
  const supportsFollow = ['android', 'harmony'].includes(String(Platform.OS));
  const follow = supportsFollow && (await Brightness.isUsingSystemBrightnessAsync());
  try {
    return await action(old);
  } finally {
    if (follow) await Brightness.restoreSystemBrightnessAsync();
    else await Brightness.setBrightnessAsync(old);
  }
}

export async function requireSystemWrite() {
  if (
    !['android', 'harmony'].includes(String(Platform.OS)) ||
    !(await Brightness.getPermissionsAsync()).granted
  ) {
    throw new CaseConditionError('系统亮度写入未获授权。');
  }
}

export function requireKnownMode(mode: Brightness.BrightnessMode) {
  if (mode !== Brightness.BrightnessMode.MANUAL && mode !== Brightness.BrightnessMode.AUTOMATIC) {
    throw new CaseConditionError('无法确定原系统模式，无法安全恢复。');
  }
}
