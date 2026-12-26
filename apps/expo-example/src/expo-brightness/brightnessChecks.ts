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
  const os = String(Platform.OS);
  if (os !== 'android' && os !== 'harmony') {
    throw new CaseConditionError(`该 API 为 Android（及 HarmonyOS 适配）平台能力，当前平台（${os}）不适用。`);
  }
  const permission = await Brightness.getPermissionsAsync();
  if (!permission.granted) {
    if (os === 'harmony') {
      throw new CaseConditionError(
        'HarmonyOS 系统限制：修改全局系统亮度需要系统级权限 ohos.permission.MANAGE_SETTINGS（仅系统应用可用），普通三方应用无法获取。如需调整当前应用窗口亮度，请使用 setBrightnessAsync / restoreSystemBrightnessAsync。'
      );
    }
    throw new CaseConditionError('系统亮度写入未获授权（需要 WRITE_SETTINGS 权限）。');
  }
}

export function requireKnownMode(mode: Brightness.BrightnessMode) {
  if (mode !== Brightness.BrightnessMode.MANUAL && mode !== Brightness.BrightnessMode.AUTOMATIC) {
    throw new CaseConditionError('无法确定原系统模式，无法安全恢复。');
  }
}
