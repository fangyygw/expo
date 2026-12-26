import { useState } from 'react';
import { Platform, Text } from 'react-native';
import * as API from 'expo-application';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLogBox } from '../StepLog';

const expected =
  'Android 两次调用均返回一致的十六进制字符串；iOS、HarmonyOS、Web 为不适用平台，调用安全抛出 ERR_UNAVAILABLE 后显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const entries: string[] = [];
    setLogs([]);
    try {
      entries.push(`1. 当前平台：${Platform.OS}，调用 API.getAndroidId()`);
      if (Platform.OS !== 'android') {
        let unavailableCode = '';
        try {
          API.getAndroidId();
        } catch (error) {
          unavailableCode =
            typeof error === 'object' && error && 'code' in error
              ? String(error.code)
              : String(error);
        }
        entries.push(`2. 捕获错误码：${unavailableCode || '未抛错'}`);
        assertResult(
          unavailableCode === 'ERR_UNAVAILABLE',
          `非 Android 平台调用 getAndroidId 预期抛出 ERR_UNAVAILABLE，实际=${unavailableCode || '未抛错'}`
        );
        entries.push('✓ 确认安全抛出 ERR_UNAVAILABLE（未崩溃）');
        throw new CaseConditionError(
          `该 API（getAndroidId）为 Android 平台特有，当前平台（${Platform.OS}）不适用（已验证调用安全抛出 ERR_UNAVAILABLE，不会崩溃）。`
        );
      }
      const first = API.getAndroidId();
      const second = API.getAndroidId();
      entries.push(`2. 首次返回值：${String(first)}（长度：${first.length}）`);
      entries.push(`3. 再次返回值：${String(second)}（长度：${second.length}）`);
      assertResult(/^[0-9a-f]+$/i.test(first), `Android ID 非十六进制格式：${String(first)}`);
      entries.push('✓ 符合十六进制格式');
      assertResult(first === second, `两次读取不一致：first=${first}，second=${second}`);
      entries.push('✓ 两次读取结果一致');
      return entries.join('\n');
    } finally {
      setLogs([...entries]);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'Android 使用同一测试包和用户执行；iOS、HarmonyOS 与 Web 属于不适用平台。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「核对 Android 安装标识」。'}</Text>
        <Text>{'2. 在「执行步骤日志」与「执行结果」确认：Android 两次返回相同十六进制值；iOS、HarmonyOS、Web 捕获 ERR_UNAVAILABLE 并显示「条件不满足」。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'核对 Android 安装标识'}>
        <ActionButton
          label={'核对 Android 安装标识'}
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
