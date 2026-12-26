import { useState } from 'react';
import { Platform, Text } from 'react-native';
import * as API from 'expo-application';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLogBox } from '../StepLog';

const expected =
  'iOS 返回 development、production 或模拟器的 null；Android、HarmonyOS、Web 为不适用平台，调用安全抛出 ERR_UNAVAILABLE 后显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const entries: string[] = [];
    setLogs([]);
    try {
      entries.push(`1. 当前平台：${Platform.OS}，调用 API.getIosPushNotificationServiceEnvironmentAsync()`);
      if (Platform.OS !== 'ios') {
        let unavailableCode = '';
        try {
          await API.getIosPushNotificationServiceEnvironmentAsync();
        } catch (error) {
          unavailableCode =
            typeof error === 'object' && error && 'code' in error
              ? String(error.code)
              : String(error);
        }
        entries.push(`2. 捕获错误码：${unavailableCode || '未抛错'}`);
        assertResult(
          unavailableCode === 'ERR_UNAVAILABLE',
          `非 iOS 平台调用 getIosPushNotificationServiceEnvironmentAsync 预期抛出 ERR_UNAVAILABLE，实际=${unavailableCode || '未抛错'}`
        );
        entries.push('✓ 确认安全抛出 ERR_UNAVAILABLE（未崩溃）');
        throw new CaseConditionError(
          `该 API（getIosPushNotificationServiceEnvironmentAsync）为 iOS 平台特有，当前平台（${Platform.OS}）不适用（已验证调用安全抛出 ERR_UNAVAILABLE，不会崩溃）。`
        );
      }
      const value = await API.getIosPushNotificationServiceEnvironmentAsync();
      entries.push(`2. 实际返回值：${JSON.stringify(value)}`);
      assertResult(
        value === null || value === 'development' || value === 'production',
        `APNs 环境值无效：${String(value)}`
      );
      entries.push(`✓ APNs 环境值有效（development / production / null）`);
      return entries.join('\n');
    } finally {
      setLogs([...entries]);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'iOS 真机需配置 APNs entitlement（模拟器返回 null）；Android、HarmonyOS 与 Web 属于不适用平台。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「读取 APNs 环境」。'}</Text>
        <Text>{'2. 在「执行步骤日志」与「执行结果」确认：iOS 核对实际返回值；Android、HarmonyOS、Web 捕获 ERR_UNAVAILABLE 并显示「条件不满足」。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取 APNs 环境'}>
        <ActionButton
          label={'读取 APNs 环境'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        <StepLogBox logs={logs} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} manual={false} />
      </Panel>
    </>
  );
}
