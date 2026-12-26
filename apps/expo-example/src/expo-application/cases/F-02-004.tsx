import { useState } from 'react';
import { Platform, Text } from 'react-native';
import * as API from 'expo-application';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLogBox } from '../StepLog';

const expected =
  'ApplicationReleaseType 全部 6 个枚举成员（0..5）完整导出；iOS 返回枚举内成员值；Android、HarmonyOS、Web 调用安全抛出 ERR_UNAVAILABLE 后显示条件不满足。';

const EXPECTED_RELEASE_TYPES: readonly (readonly [string, number])[] = [
  ['UNKNOWN', 0],
  ['SIMULATOR', 1],
  ['ENTERPRISE', 2],
  ['DEVELOPMENT', 3],
  ['AD_HOC', 4],
  ['APP_STORE', 5],
];

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const entries: string[] = [];
    setLogs([]);
    try {
      entries.push(`1. 当前平台：${Platform.OS}，校验 ApplicationReleaseType 枚举（0..5）`);
      for (const [key, expectedVal] of EXPECTED_RELEASE_TYPES) {
        const actualVal = API.ApplicationReleaseType[key as keyof typeof API.ApplicationReleaseType];
        assertResult(
          actualVal === expectedVal,
          `ApplicationReleaseType.${key} 不符：实际=${String(actualVal)}，预期=${expectedVal}`
        );
      }
      entries.push(
        `✓ 枚举 6 项完整：${EXPECTED_RELEASE_TYPES.map(([k, v]) => `${k}=${v}`).join(', ')}`
      );

      entries.push('2. 调用 API.getIosApplicationReleaseTypeAsync()');
      if (Platform.OS !== 'ios') {
        let unavailableCode = '';
        try {
          await API.getIosApplicationReleaseTypeAsync();
        } catch (error) {
          unavailableCode =
            typeof error === 'object' && error && 'code' in error
              ? String(error.code)
              : String(error);
        }
        entries.push(`3. 捕获错误码：${unavailableCode || '未抛错'}`);
        assertResult(
          unavailableCode === 'ERR_UNAVAILABLE',
          `非 iOS 平台调用 getIosApplicationReleaseTypeAsync 预期抛出 ERR_UNAVAILABLE，实际=${unavailableCode || '未抛错'}`
        );
        entries.push('✓ 确认安全抛出 ERR_UNAVAILABLE（未崩溃）');
        throw new CaseConditionError(
          `该 API（getIosApplicationReleaseTypeAsync）为 iOS 平台特有，当前平台（${Platform.OS}）不适用（ApplicationReleaseType 6 项枚举已验证，调用安全抛出 ERR_UNAVAILABLE，不会崩溃）。`
        );
      }
      const value = await API.getIosApplicationReleaseTypeAsync();
      const name = API.ApplicationReleaseType[value];
      entries.push(`3. 实际返回值：${String(name)}（${String(value)}）`);
      assertResult(typeof name === 'string', `返回值不属于 ApplicationReleaseType：${String(value)}`);
      entries.push('✓ 返回值属于 ApplicationReleaseType 枚举');
      return entries.join('\n');
    } finally {
      setLogs([...entries]);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'iOS 记录测试包来源（模拟器、开发或分发渠道）；Android、HarmonyOS 与 Web 属于不适用平台（但仍会校验 ApplicationReleaseType 枚举）。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「读取 iOS 发布类型」。'}</Text>
        <Text>{'2. 在「执行步骤日志」与「执行结果」确认：ApplicationReleaseType 0..5 均校验通过；iOS 输出实际枚举名称与数值；Android、HarmonyOS、Web 捕获 ERR_UNAVAILABLE 并显示「条件不满足」。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取 iOS 发布类型'}>
        <ActionButton
          label={'读取 iOS 发布类型'}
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
