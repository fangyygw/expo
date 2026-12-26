import { Platform, Text } from 'react-native';
import * as API from 'expo-task-manager';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '返回布尔值；在支持后台任务调度（iOS BGTaskScheduler / Android WorkManager / HarmonyOS WorkScheduler）的真机上应返回 true。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const value = await API.isAvailableAsync();
    assertResult(typeof value === 'boolean', `可用性返回值不是布尔值：${typeof value}。`);
    return [
      `1. 当前平台：${Platform.OS}`,
      `2. TaskManager.isAvailableAsync() => ${value}`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'已安装包含 expo-task-manager 原生模块的示例应用。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击下方「检查后台任务管理能力」按钮。'}</Text>
        <Text>{'2. 查看「执行结果」中的平台与布尔值日志，确认 Result 自动判定为 PASS。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="检查后台任务管理能力">
        <ActionButton
          label="检查后台任务管理能力"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
