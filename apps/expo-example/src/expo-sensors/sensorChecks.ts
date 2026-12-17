import type { PermissionResponse } from 'expo';

import { CaseConditionError } from '../registry';
import { assertResult } from '../validation/publicTypes';

type Subscribe = (receive: (event: unknown) => void) => { remove(): void };

export function permissionSummary(value: PermissionResponse) {
  assertResult(
    ['granted', 'denied', 'undetermined'].includes(value.status) &&
      value.granted === (value.status === 'granted') &&
      typeof value.canAskAgain === 'boolean',
    '权限字段错误：' + JSON.stringify(value)
  );
  return JSON.stringify(value);
}

export async function requireSensor(sensor: {
  isAvailableAsync(): Promise<boolean>;
  getPermissionsAsync(): Promise<PermissionResponse>;
}) {
  if (!(await sensor.isAvailableAsync())) throw new CaseConditionError('设备或当前平台没有此传感器。');
  if (!(await sensor.getPermissionsAsync()).granted) throw new CaseConditionError('先到该传感器的权限用例申请权限。');
}

export async function capture(subscribe: Subscribe, count: number, timeout = 5000) {
  const samples: unknown[] = [];
  let subscription: ReturnType<Subscribe> | undefined;
  let deadline: ReturnType<typeof setTimeout> | undefined;
  try {
    await new Promise<void>((resolve, reject) => {
      deadline = setTimeout(() => reject(new Error('等待传感器样本超时，已收到 ' + samples.length + ' 条。')), timeout);
      subscription = subscribe((event) => {
        if (samples.length === count) return;
        samples.push(event);
        if (samples.length === count) resolve();
      });
    });
  } finally {
    clearTimeout(deadline);
    subscription?.remove();
  }
  return samples;
}

export async function timedCapture(subscribe: Subscribe) {
  const started = Date.now();
  const timed = await capture((receive) => subscribe((event) => receive({ value: event, at: Date.now() - started })), 3);
  return timed as { value: unknown; at: number }[];
}

function finiteFields(value: unknown, fields: string[]) {
  if (!value || typeof value !== 'object') return false;
  const data = value as Record<string, unknown>;
  return fields.every((field) => typeof data[field] === 'number' && Number.isFinite(data[field]));
}

export function verifySample(sensor: string, sample: unknown) {
  assertResult(sample && typeof sample === 'object', '事件未返回读数对象。');
  const value = sample as Record<string, unknown>;
  let valid;
  if (sensor === 'DeviceMotion') {
    valid = finiteFields(value.accelerationIncludingGravity, ['x', 'y', 'z', 'timestamp']) &&
      finiteFields(value.rotation, ['alpha', 'beta', 'gamma', 'timestamp']) &&
      finiteFields(value, ['orientation', 'interval']);
  } else if (sensor === 'Barometer') {
    valid = finiteFields(value, ['pressure', 'timestamp']) && Number(value.pressure) > 0;
  } else if (sensor === 'LightSensor') {
    valid = finiteFields(value, ['illuminance', 'timestamp']) && Number(value.illuminance) >= 0;
  } else {
    valid = finiteFields(value, ['x', 'y', 'z', 'timestamp']);
  }
  assertResult(valid, '传感器字段无效：' + JSON.stringify(sample));
  return JSON.stringify(sample);
}
