import { useState } from 'react';
import { Text } from 'react-native';
import * as API from 'expo-location';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Note, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'navigator.geolocation 具有 getCurrentPosition、watchPosition 和 clearWatch，执行后恢复原环境。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const steps: string[] = [];
    const hadWindow = Object.prototype.hasOwnProperty.call(globalThis, 'window');
    const windowDescriptor = hadWindow
      ? Object.getOwnPropertyDescriptor(globalThis, 'window')
      : undefined;
    const hadNavigator =
      typeof globalThis.navigator === 'object' && globalThis.navigator !== null;
    const navigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    const prevNavigator = globalThis.navigator;
    const geoDescriptor = hadNavigator
      ? Object.getOwnPropertyDescriptor(prevNavigator, 'geolocation')
      : undefined;
    const prevGeo = hadNavigator ? prevNavigator.geolocation : undefined;
    steps.push(
      `[步骤1] 执行前状态：hadNavigator=${hadNavigator}，hasOwnGeolocation=${Boolean(geoDescriptor)}`
    );

    try {
      API.installWebGeolocationPolyfill();
      const geo = globalThis.navigator?.geolocation;
      const methods = [geo?.getCurrentPosition, geo?.watchPosition, geo?.clearWatch];
      const ok = Boolean(geo && methods.every((method) => typeof method === 'function'));
      steps.push(
        `[步骤2] 安装后检查：getCurrentPosition=${typeof geo?.getCurrentPosition}，watchPosition=${typeof geo?.watchPosition}，clearWatch=${typeof geo?.clearWatch}`
      );
      assertResult(ok, '缺少地理定位兼容入口。');
    } finally {
      if (hadNavigator) {
        const currentDesc = Object.getOwnPropertyDescriptor(prevNavigator, 'geolocation');
        if (geoDescriptor) {
          if (
            currentDesc?.value !== geoDescriptor.value &&
            geoDescriptor.configurable !== false
          ) {
            Object.defineProperty(prevNavigator, 'geolocation', geoDescriptor);
          }
        } else if (Object.prototype.hasOwnProperty.call(prevNavigator, 'geolocation')) {
          Reflect.deleteProperty(prevNavigator, 'geolocation');
        }
      } else {
        if (navigatorDescriptor) {
          Object.defineProperty(globalThis, 'navigator', navigatorDescriptor);
        } else if (Object.prototype.hasOwnProperty.call(globalThis, 'navigator')) {
          Reflect.deleteProperty(globalThis, 'navigator');
        }
        if (!hadWindow && Object.prototype.hasOwnProperty.call(globalThis, 'window')) {
          Reflect.deleteProperty(globalThis, 'window');
        } else if (hadWindow && windowDescriptor && windowDescriptor.configurable !== false) {
          const currentWindowDesc = Object.getOwnPropertyDescriptor(globalThis, 'window');
          if (currentWindowDesc?.value !== windowDescriptor.value) {
            Object.defineProperty(globalThis, 'window', windowDescriptor);
          }
        }
      }
    }

    const restored = hadNavigator
      ? geoDescriptor
        ? globalThis.navigator?.geolocation === prevGeo
        : !Object.prototype.hasOwnProperty.call(globalThis.navigator, 'geolocation')
      : navigatorDescriptor
        ? globalThis.navigator === navigatorDescriptor.value
        : !Object.prototype.hasOwnProperty.call(globalThis, 'navigator');
    steps.push(`[步骤3] 环境恢复校验：restored=${restored}`);
    assertResult(restored, '执行后未能恢复原 navigator.geolocation。');
    setLogs(steps);
    return steps.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>
          {'在独立测试包运行（iOS / Android / HarmonyOS 通用）。执行后恢复原 navigator.geolocation（若原本不存在也会移除）。'}
        </Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「核对地理定位兼容入口」。'}</Text>
        <Text>{'2. 查看「交互测试」中的步骤日志及「执行结果」，确认三个成员可调用且环境已恢复。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="核对地理定位兼容入口">
        <ActionButton
          label="核对地理定位兼容入口"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        {logs.length > 0 ? <Note>{logs.join('\n')}</Note> : null}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
