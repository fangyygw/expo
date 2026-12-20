import { Text } from 'react-native';
import * as API from 'expo-background-task';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  '获取到有效 BackgroundTaskStatus 枚举值（支持 WorkScheduler 的 HarmonyOS 设备为 Available=2），且 BackgroundTaskStatus 与 BackgroundTaskResult 枚举常量完整。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const status = await API.getStatusAsync();
    assertResult(
      typeof API.BackgroundTaskStatus[status] === 'string',
      `原生返回了未知状态值：${String(status)}。`
    );
    assertResult(
      API.BackgroundTaskStatus.Restricted === 1 && API.BackgroundTaskStatus.Available === 2,
      'BackgroundTaskStatus 枚举值与上游定义不一致。'
    );
    assertResult(
      API.BackgroundTaskResult.Success === 1 && API.BackgroundTaskResult.Failed === 2,
      'BackgroundTaskResult 枚举值与上游定义不一致。'
    );
    return [
      `1. getStatusAsync() => ${status} (${API.BackgroundTaskStatus[status]})`,
      '2. BackgroundTaskStatus 校验通过（Restricted=1, Available=2）',
      '3. BackgroundTaskResult 校验通过（Success=1, Failed=2）',
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'已安装启用 expo-background-task 原生模块的示例应用。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击下方「读取后台调度状态」按钮。'}</Text>
        <Text>{'2. 查看「执行结果」中的状态值与枚举校验日志，确认 Result 自动判定为 PASS。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="读取后台调度状态">
        <ActionButton
          label="读取后台调度状态"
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
