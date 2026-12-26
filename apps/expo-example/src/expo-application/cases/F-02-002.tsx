import { useState } from 'react';
import { Platform, Text } from 'react-native';
import * as API from 'expo-application';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLogBox } from '../StepLog';

const expected =
  'iOS 返回符合 UUID 格式的厂商标识（重启未解锁前可能为 null）；Android、HarmonyOS、Web 为不适用平台，调用安全抛出 ERR_UNAVAILABLE 后显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const entries: string[] = [];
    setLogs([]);
    try {
      entries.push(`1. 当前平台：${Platform.OS}，调用 API.getIosIdForVendorAsync()`);
      if (Platform.OS !== 'ios') {
        let unavailableCode = '';
        try {
          await API.getIosIdForVendorAsync();
        } catch (error) {
          unavailableCode =
            typeof error === 'object' && error && 'code' in error
              ? String(error.code)
              : String(error);
        }
        entries.push(`2. 捕获错误码：${unavailableCode || '未抛错'}`);
        assertResult(
          unavailableCode === 'ERR_UNAVAILABLE',
          `非 iOS 平台调用 getIosIdForVendorAsync 预期抛出 ERR_UNAVAILABLE，实际=${unavailableCode || '未抛错'}`
        );
        entries.push('✓ 确认安全抛出 ERR_UNAVAILABLE（未崩溃）');
        throw new CaseConditionError(
          `该 API（getIosIdForVendorAsync）为 iOS 平台特有，当前平台（${Platform.OS}）不适用（已验证调用安全抛出 ERR_UNAVAILABLE，不会崩溃）。`
        );
      }
      const value = await API.getIosIdForVendorAsync();
      entries.push(`2. 实际返回值：${String(value)}`);
      if (value === null) {
        entries.push('⚠ 系统暂未返回 IDFV（解锁设备后可重试）');
        throw new CaseConditionError('系统暂未返回 IDFV，解锁设备后可以重试。');
      }
      assertResult(
        /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value),
        `IDFV 不符合 UUID 格式：${value}`
      );
      entries.push(`✓ IDFV 符合 UUID 格式（长度：${value.length}）`);
      return entries.join('\n');
    } finally {
      setLogs([...entries]);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'iOS 需在启动后解锁设备；Android、HarmonyOS 与 Web 属于不适用平台。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「核对 iOS 厂商标识」。'}</Text>
        <Text>{'2. 在「执行步骤日志」与「执行结果」确认：iOS 输出实际 UUID 并校验格式；Android、HarmonyOS、Web 捕获 ERR_UNAVAILABLE 并显示「条件不满足」。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'核对 iOS 厂商标识'}>
        <ActionButton
          label={'核对 iOS 厂商标识'}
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
