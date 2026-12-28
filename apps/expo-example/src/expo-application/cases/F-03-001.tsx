import { useState } from 'react';
import { Platform, Text } from 'react-native';
import * as API from 'expo-application';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLogBox } from '../StepLog';

const expected = 'iOS、Android 与 HarmonyOS 返回有效 Date，时间大于 Unix 纪元且不晚于当前时间；Web 显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const entries: string[] = [];
    setLogs([]);
    try {
      entries.push(`1. 当前平台：${Platform.OS}，调用 API.getInstallationTimeAsync()`);
      if (Platform.OS === 'web') {
        entries.push('⚠ Web 平台无应用安装时间');
        throw new CaseConditionError('当前平台（web）不适用：Web 没有应用安装时间。');
      }
      const now = Date.now();
      const value = await API.getInstallationTimeAsync();
      const ts = value instanceof Date ? value.getTime() : NaN;
      entries.push(`2. 实际返回值：${value instanceof Date ? value.toISOString() : String(value)}（ts=${ts} ms，now=${now} ms）`);
      assertResult(
        value instanceof Date && Number.isFinite(ts) && ts > 0 && ts <= now,
        `首次安装时间无效：实际=${String(value)}（ts=${ts}，now=${now}）`
      );
      entries.push('✓ Date 实例有效，且满足 0 < installationTime <= Date.now()');
      return entries.join('\n');
    } finally {
      setLogs([...entries]);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用 iOS、Android 或 HarmonyOS 设备（Web 不支持）。设备系统时间需正确。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「读取首次安装时间」。'}</Text>
        <Text>{'2. 在「执行步骤日志」与「执行结果」核对返回的 ISO 时间和毫秒时间戳是否合理。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取首次安装时间'}>
        <ActionButton
          label={'读取首次安装时间'}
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
