import { addNetworkStateListener, getNetworkStateAsync, NetworkStateType, type NetworkState } from 'expo-network';
import { useEffect, useRef } from 'react';

import { CaseConditionError } from '../registry';
import { assertResult } from '../validation/publicTypes';

export function checkNetworkState(value: NetworkState) {
  assertResult(value && typeof value === 'object', '网络状态不是对象。');
  assertResult(value.type === undefined || Object.values(NetworkStateType).includes(value.type), '网络类型不在枚举内。');
  for (const status of [value.isConnected, value.isInternetReachable]) {
    assertResult(status === undefined || typeof status === 'boolean', '联网状态不是布尔值。');
  }
  if (value.type === NetworkStateType.NONE) {
    assertResult(value.isConnected !== true && value.isInternetReachable !== true, '无网络时仍报告可连接。');
  }
}

function stateChanged(a: NetworkState, b: NetworkState) {
  return a.type !== b.type || a.isConnected !== b.isConnected || a.isInternetReachable !== b.isInternetReachable;
}

export function useNetworkObservation() {
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);

  return async () => {
    controller.current?.abort();
    const { signal } = (controller.current = new AbortController());
    const original = await getNetworkStateAsync();
    let observed: NetworkState | undefined;
    const subscription = addNetworkStateListener((event) => {
      if (stateChanged(original, event)) observed = event;
    });
    try {
      const deadline = Date.now() + 25000;
      while (!observed && !signal.aborted && Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
      if (signal.aborted) throw new CaseConditionError('已退出观察。');
      if (!observed) {
        const current = await getNetworkStateAsync();
        if (!stateChanged(original, current)) throw new CaseConditionError('系统网络状态未变化。');
        throw new Error('系统网络状态已切换，未收到事件。');
      }
      checkNetworkState(observed);
      return observed;
    } finally {
      subscription.remove();
    }
  };
}
