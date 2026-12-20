import { useCallback, useEffect, useRef } from 'react';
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

export async function requireSensor(
  sensor: {
    isAvailableAsync(): Promise<boolean>;
    getPermissionsAsync(): Promise<PermissionResponse>;
  },
  options?: { permissionHint?: string }
) {
  if (!(await sensor.isAvailableAsync())) {
    throw new CaseConditionError('当前设备或平台不具备该传感器硬件，跳过测试。');
  }
  if (!(await sensor.getPermissionsAsync()).granted) {
    throw new CaseConditionError(
      options?.permissionHint ?? '未授予该传感器访问权限，请先在对应权限用例中申请授权。'
    );
  }
}

export function useAbortSignal() {
  const controllerRef = useRef<AbortController | null>(null);

  const abort = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
  }, []);

  const createSignal = useCallback(() => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    return controller.signal;
  }, []);

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
      controllerRef.current = null;
    };
  }, []);

  return { createSignal, abort };
}

export async function capture(
  subscribe: Subscribe,
  count: number,
  timeout = 5000,
  signal?: AbortSignal
) {
  const samples: unknown[] = [];
  let subscription: ReturnType<Subscribe> | undefined;
  let deadline: ReturnType<typeof setTimeout> | undefined;
  let onAbort: (() => void) | undefined;

  if (signal?.aborted) {
    throw new CaseConditionError('监听已手动停止或页面已退出。');
  }

  try {
    await new Promise<void>((resolve, reject) => {
      onAbort = () => {
        reject(new CaseConditionError('监听已手动停止，已收到 ' + samples.length + ' 条样本。'));
      };
      signal?.addEventListener('abort', onAbort, { once: true });

      deadline = setTimeout(
        () => reject(new Error('等待传感器样本超时（' + timeout + ' ms），已收到 ' + samples.length + ' 条。')),
        timeout
      );
      subscription = subscribe((event) => {
        if (samples.length === count) return;
        samples.push(event);
        if (samples.length === count) resolve();
      });
    });
  } finally {
    clearTimeout(deadline);
    if (onAbort) {
      signal?.removeEventListener('abort', onAbort);
    }
    subscription?.remove();
  }
  return samples;
}

export async function timedCapture(
  subscribe: Subscribe,
  options?: { count?: number; timeout?: number; signal?: AbortSignal }
) {
  const started = Date.now();
  const count = options?.count ?? 3;
  const timeout = options?.timeout ?? 5000;
  const timed = await capture(
    (receive) => subscribe((event) => receive({ value: event, at: Date.now() - started })),
    count,
    timeout,
    options?.signal
  );
  return timed as { value: unknown; at: number }[];
}

function finiteFields(value: unknown, fields: string[]) {
  if (!value || typeof value !== 'object') return false;
  const data = value as Record<string, unknown>;
  return fields.every((field) => typeof data[field] === 'number' && Number.isFinite(data[field]));
}

function fmt(value: unknown, digits = 4) {
  return typeof value === 'number' && Number.isFinite(value) ? value.toFixed(digits) : String(value);
}

const VALID_ORIENTATIONS = [0, 90, 180, -90];

export function verifySample(sensor: string, sample: unknown) {
  assertResult(sample && typeof sample === 'object', '事件未返回读数对象。');
  const value = sample as Record<string, unknown>;
  let valid = false;
  let summary = '';

  if (sensor === 'DeviceMotion') {
    const accelValid =
      value.acceleration === null ||
      value.acceleration === undefined ||
      finiteFields(value.acceleration, ['x', 'y', 'z', 'timestamp']);
    const rateValid =
      value.rotationRate === null ||
      value.rotationRate === undefined ||
      finiteFields(value.rotationRate, ['alpha', 'beta', 'gamma', 'timestamp']);
    valid =
      finiteFields(value.accelerationIncludingGravity, ['x', 'y', 'z', 'timestamp']) &&
      finiteFields(value.rotation, ['alpha', 'beta', 'gamma', 'timestamp']) &&
      finiteFields(value, ['orientation', 'interval']) &&
      VALID_ORIENTATIONS.includes(Number(value.orientation)) &&
      Number(value.interval) > 0 &&
      accelValid &&
      rateValid;
    if (valid) {
      const g = value.accelerationIncludingGravity as Record<string, number>;
      const r = value.rotation as Record<string, number>;
      summary =
        `orientation=${value.orientation}°, interval=${value.interval}ms, ` +
        `accelG=(${fmt(g.x, 3)}, ${fmt(g.y, 3)}, ${fmt(g.z, 3)}) m/s², ` +
        `rot=(α:${fmt(r.alpha, 3)}, β:${fmt(r.beta, 3)}, γ:${fmt(r.gamma, 3)}) rad`;
    }
  } else if (sensor === 'Barometer') {
    valid = finiteFields(value, ['pressure', 'timestamp']) && Number(value.pressure) > 0;
    if (valid) {
      summary = `pressure=${fmt(value.pressure, 2)} hPa, t=${fmt(value.timestamp, 3)}s`;
    }
  } else if (sensor === 'LightSensor') {
    valid = finiteFields(value, ['illuminance', 'timestamp']) && Number(value.illuminance) >= 0;
    if (valid) {
      summary = `illuminance=${fmt(value.illuminance, 2)} lx, t=${fmt(value.timestamp, 3)}s`;
    }
  } else {
    valid = finiteFields(value, ['x', 'y', 'z', 'timestamp']);
    if (valid) {
      const unit =
        sensor === 'Accelerometer'
          ? 'g'
          : sensor === 'Gyroscope'
            ? 'rad/s'
            : 'μT';
      summary = `x=${fmt(value.x)}, y=${fmt(value.y)}, z=${fmt(value.z)} (${unit}), t=${fmt(value.timestamp, 3)}s`;
    }
  }

  assertResult(valid, '传感器字段无效：' + JSON.stringify(sample));
  return summary || JSON.stringify(sample);
}
