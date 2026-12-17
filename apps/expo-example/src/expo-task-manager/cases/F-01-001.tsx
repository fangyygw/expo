import { Text } from 'react-native';
import * as API from 'expo-task-manager';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { registrationProbes } from '../../backgroundTestTasks';

const expected = "入口定义的后台任务为 true，虚构任务为 false。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const defined = API.isTaskDefined(registrationProbes.worker);
    const unknown = API.isTaskDefined('expo-example.task.not-defined');
    assertResult(defined && !unknown, '已定义和未知任务的结果不符合约定。');
    return '已知：' + defined + '；未知：' + unknown;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用已配置后台任务的开发版 Demo。此用例只使用专用任务标识。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「检查已知与未知任务」。"}</Text>
        <Text>{"2. 查看「执行结果」中的任务状态和配置断言。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"检查已知与未知任务"}>
        <ActionButton
          label={"检查已知与未知任务"}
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
