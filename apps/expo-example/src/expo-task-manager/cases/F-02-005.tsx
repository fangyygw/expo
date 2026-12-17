import { Text } from 'react-native';
import * as API from 'expo-task-manager';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withTask } from '../taskFixtures';

const expected = "只在任务清单仅包含本用例任务时执行。注销后清单为空。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withTask(async (name) => {
      const registered = await API.getRegisteredTasksAsync();
      if (registered.some((task) => task.taskName !== name)) throw new CaseConditionError('存在其他任务。请在全新的独立 Demo 中执行。');
      await API.unregisterAllTasksAsync();
      assertResult((await API.getRegisteredTasksAsync()).length === 0, '任务清单未清空。');
      return '本轮唯一测试任务已移除。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用已配置后台任务的开发版 Demo。此用例只使用专用任务标识。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「清理独立的测试任务清单」。"}</Text>
        <Text>{"2. 查看「执行结果」中的任务状态和配置断言。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"清理独立的测试任务清单"}>
        <ActionButton
          label={"清理独立的测试任务清单"}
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
