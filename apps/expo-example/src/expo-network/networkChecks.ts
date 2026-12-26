import { addNetworkStateListener, getNetworkStateAsync, NetworkStateType, type NetworkState } from 'expo-network';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

import { CaseConditionError } from '../registry';
import { assertResult } from '../validation/publicTypes';

const EXPECTED_NETWORK_TYPES: readonly NetworkStateType[] = [
  NetworkStateType.NONE,
  NetworkStateType.UNKNOWN,
  NetworkStateType.CELLULAR,
  NetworkStateType.WIFI,
  NetworkStateType.BLUETOOTH,
  NetworkStateType.ETHERNET,
  NetworkStateType.WIMAX,
  NetworkStateType.VPN,
  NetworkStateType.OTHER,
];

export function assertNetworkStateTypeEnum() {
  const values = Object.values(NetworkStateType);
  assertResult(
    values.length === EXPECTED_NETWORK_TYPES.length,
    `NetworkStateType 枚举数量应为 ${EXPECTED_NETWORK_TYPES.length}，实际为 ${values.length}。`
  );
  for (const type of EXPECTED_NETWORK_TYPES) {
    assertResult(values.includes(type), `NetworkStateType 缺少枚举值 ${type}。`);
  }
}

export function checkNetworkState(value: NetworkState) {
  assertResult(value && typeof value === 'object', '网络状态不是对象。');
  assertResult(
    value.type === undefined || Object.values(NetworkStateType).includes(value.type),
    `网络类型不在枚举内：${String(value.type)}。`
  );
  for (const status of [value.isConnected, value.isInternetReachable]) {
    assertResult(status === undefined || typeof status === 'boolean', '联网状态不是布尔值。');
  }
  if (value.type === NetworkStateType.NONE) {
    assertResult(
      value.isConnected !== true && value.isInternetReachable !== true,
      '无网络（NONE）时仍报告可连接或互联网可达。'
    );
  }
  // iOS reports active VPN tunnels (utun) as UNKNOWN with isConnected=true.
  if (Platform.OS !== 'web' && Platform.OS !== 'ios' && value.type === NetworkStateType.UNKNOWN) {
    assertResult(value.isConnected !== true, '未知网络类型（UNKNOWN）时 isConnected 不应为 true。');
  }
  if (value.isConnected === false) {
    assertResult(value.isInternetReachable !== true, '未连接（isConnected=false）时 isInternetReachable 不应为 true。');
  }
}

function stateChanged(a: NetworkState, b: NetworkState) {
  return (
    a.type !== b.type
    || a.isConnected !== b.isConnected
    || a.isInternetReachable !== b.isInternetReachable
  );
}

export type NetworkObservationResult = {
  original: NetworkState;
  observed: NetworkState;
  elapsedMs: number;
};

export function useNetworkObservation() {
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);

  return async (): Promise<NetworkObservationResult> => {
    controller.current?.abort();
    const { signal } = (controller.current = new AbortController());
    const started = Date.now();
    const original = await getNetworkStateAsync();
    checkNetworkState(original);
    let observed: NetworkState | undefined;
    const subscription = addNetworkStateListener((event) => {
      if (stateChanged(original, event)) {
        observed = event;
      }
    });
    try {
      const deadline = Date.now() + 25000;
      while (!observed && !signal.aborted && Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
      if (signal.aborted) {
        throw new CaseConditionError('已取消或离开页面，停止网络变更观察。');
      }
      if (!observed) {
        const current = await getNetworkStateAsync();
        if (!stateChanged(original, current)) {
          throw new CaseConditionError('25 秒内系统网络状态未发生变化，请在监听期间手动切换或断开网络后重试。');
        }
        throw new Error(
          `系统网络状态已由 ${JSON.stringify(original)} 变为 ${JSON.stringify(current)}，但监听回调未触发。`
        );
      }
      checkNetworkState(observed);
      return {
        original,
        observed,
        elapsedMs: Date.now() - started,
      };
    } finally {
      subscription.remove();
    }
  };
}
