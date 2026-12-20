import { BatteryState, type PowerState } from 'expo-battery';
import { useEffect, useRef } from 'react';

import { CaseConditionError } from '../registry';
import { assertResult } from '../validation/publicTypes';

const STATE_LABELS: Record<number, string> = {
  [BatteryState.UNKNOWN]: 'UNKNOWN（未知，0）',
  [BatteryState.UNPLUGGED]: 'UNPLUGGED（未充电/放电中，1）',
  [BatteryState.CHARGING]: 'CHARGING（充电中，2）',
  [BatteryState.FULL]: 'FULL（已充满，3）',
  [BatteryState.NOT_CHARGING]: 'NOT_CHARGING（已接电源未充电，4）',
};

export function formatBatteryState(value: BatteryState): string {
  return STATE_LABELS[value] ?? `未知枚举值 (${String(value)})`;
}

export function formatBatteryLevel(value: number): string {
  if (value === -1) return '未知 (-1)';
  return `${Math.round(value * 100)}% (${value})`;
}

export function checkLevel(value: number) {
  assertResult(
    Number.isFinite(value) && (value === -1 || (value >= 0 && value <= 1)),
    '电量比例无效：' + value
  );
}

export function checkPower(value: PowerState) {
  checkLevel(value.batteryLevel);
  assertResult(
    BatteryState[value.batteryState] !== undefined && typeof value.lowPowerMode === 'boolean',
    '电源状态字段无效。'
  );
}

export function useBatteryObservation() {
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  return () => {
    controller.current?.abort();
    controller.current = new AbortController();
    return controller.current.signal;
  };
}

export async function observeBatteryChange<T>(
  subscribe: (receive: (value: T) => void) => { remove(): void },
  read: () => Promise<T>,
  original: T,
  maxWait: number,
  signal: AbortSignal
) {
  let event: T | undefined;
  const subscription = subscribe((next) => {
    event = next;
  });
  try {
    const deadline = Date.now() + maxWait;
    while (event === undefined && !signal.aborted && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    if (signal.aborted) throw new CaseConditionError('已退出观察。');
    const actual = await read();
    if (event === undefined && actual === original) {
      throw new CaseConditionError('观察期内系统状态未变化。请调整设备状态后重试。');
    }
    assertResult(event !== undefined, '系统字段已变化，但观察期内没有收到事件。');
    return { event, actual };
  } finally {
    subscription.remove();
  }
}
