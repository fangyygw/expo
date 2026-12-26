import { useState } from 'react';
import { Platform, Text } from 'react-native';
import * as API from 'expo-application';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLogBox } from '../StepLog';

const expected =
  'Android 与 HarmonyOS 均返回有效 Date，且满足 0 < 安装时间 <= 最后更新 <= 当前时间；iOS 与 Web 不提供该 API，验证抛出 ERR_UNAVAILABLE 后显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const entries: string[] = [];
    setLogs([]);
    try {
      entries.push(`1. 当前平台：${Platform.OS}，调用 API.getLastUpdateTimeAsync()`);
      if (Platform.OS === 'ios' || Platform.OS === 'web') {
        let unavailableCode = '';
        try {
          await API.getLastUpdateTimeAsync();
        } catch (error) {
          unavailableCode =
            typeof error === 'object' && error && 'code' in error
              ? String(error.code)
              : String(error);
        }
        entries.push(`2. 捕获错误码：${unavailableCode || '未抛错'}`);
        assertResult(
          unavailableCode === 'ERR_UNAVAILABLE',
          `平台 ${Platform.OS} 调用 getLastUpdateTimeAsync 预期抛出 ERR_UNAVAILABLE，实际=${unavailableCode || '未抛错'}`
        );
        entries.push('✓ 确认安全抛出 ERR_UNAVAILABLE（未崩溃）');
        throw new CaseConditionError(
          `该 API（getLastUpdateTimeAsync）不适用于当前平台（${Platform.OS}）：仅 Android 和 HarmonyOS 提供应用更新时间（已验证调用安全抛出 ERR_UNAVAILABLE，不会崩溃）。`
        );
      }
      const now = Date.now();
      const [installed, updated] = await Promise.all([
        API.getInstallationTimeAsync(),
        API.getLastUpdateTimeAsync(),
      ]);
      const installedTs = installed instanceof Date ? installed.getTime() : NaN;
      const updatedTs = updated instanceof Date ? updated.getTime() : NaN;
      entries.push(`2. getInstallationTimeAsync()：${installed instanceof Date ? installed.toISOString() : String(installed)}（${installedTs} ms）`);
      entries.push(`3. getLastUpdateTimeAsync()：${updated instanceof Date ? updated.toISOString() : String(updated)}（${updatedTs} ms）`);
      entries.push(`4. 当前时间戳：${now} ms；差值：${updatedTs - installedTs} ms`);
      assertResult(
        installed instanceof Date &&
          updated instanceof Date &&
          Number.isFinite(installedTs) &&
          Number.isFinite(updatedTs) &&
          installedTs > 0 &&
          installedTs <= updatedTs &&
          updatedTs <= now,
        `安装或更新时间顺序不符：installed=${installedTs}，updated=${updatedTs}，now=${now}`
      );
      entries.push('✓ 满足 0 < 安装时间 <= 最后更新 <= 当前时间');
      return entries.join('\n');
    } finally {
      setLogs([...entries]);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'Android 与 HarmonyOS 可读取安装与最后更新时间（设备系统时间需正确）；iOS 与 Web 不提供应用更新时间接口。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「核对应用更新时间」。'}</Text>
        <Text>{'2. 在「执行步骤日志」与「执行结果」确认：Android 与 HarmonyOS 输出两个 Date 并核对先后顺序；iOS 与 Web 捕获 ERR_UNAVAILABLE 并显示「条件不满足」。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'核对应用更新时间'}>
        <ActionButton
          label={'核对应用更新时间'}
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
