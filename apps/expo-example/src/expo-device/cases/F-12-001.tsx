import { useState } from 'react';
import { Platform, Text } from 'react-native';
import * as Device from 'expo-device';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLogBox } from '../StepLog';

const expected =
  'iOS、Android 与 HarmonyOS 两次读数均为非负毫秒数，保持前台间隔 300 ms 后第二次读数严格大于第一次；Web 显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const entries: string[] = [];
    setLogs([]);
    try {
      entries.push(`1. 当前平台：${Platform.OS}，调用 Device.getUptimeAsync()`);
      if (Platform.OS === 'web') {
        entries.push('⚠ Web 平台无设备启动时长');
        throw new CaseConditionError('当前平台（web）不适用：Web 没有设备启动时长。');
      }
      const first = await Device.getUptimeAsync();
      entries.push(`2. 首次读数：${first} ms（约 ${(first / 1000).toFixed(1)} s）`);
      await new Promise((resolve) => setTimeout(resolve, 300));
      const second = await Device.getUptimeAsync();
      const delta = second - first;
      entries.push(`3. 间隔 300 ms 后再次读数：${second} ms（增长差值：+${delta} ms）`);
      assertResult(
        Number.isFinite(first) && Number.isFinite(second) && first >= 0 && second > first,
        `启动时长无效或没有增长：首次=${first}，再次=${second}`
      );
      entries.push('✓ 两次时长均有效且严格递增');
      return entries.join('\n');
    } finally {
      setLogs([...entries]);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用 iOS、Android 或 HarmonyOS 设备（Web 不支持）。执行期间保持应用在前台。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「检查启动时长」，程序自动间隔 300 ms 读取两次。'}</Text>
        <Text>{'2. 在「执行步骤日志」与「执行结果」核对两次毫秒数及正向增长差值。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'检查启动时长'}>
        <ActionButton
          label={'检查启动时长'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        <StepLogBox logs={logs} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} manual={false} state={state} />
      </Panel>
    </>
  );
}
