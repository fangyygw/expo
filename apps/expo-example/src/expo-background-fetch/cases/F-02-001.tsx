import { Text } from 'react-native';
import * as API from 'expo-background-fetch';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import * as TaskManager from 'expo-task-manager';
import { registrationProbes } from '../../backgroundTestTasks';

const expected = "注册时为 true，注销后为 false。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (!(await TaskManager.isAvailableAsync())) throw new CaseConditionError('当前宿主不支持任务调度。');
    const name = registrationProbes.fetch;
    if (await TaskManager.isTaskRegisteredAsync(name)) throw new CaseConditionError('该测试任务正在使用中。');
    try {
      await API.registerTaskAsync(name, { minimumInterval: 7200 });
      assertResult(await TaskManager.isTaskRegisteredAsync(name), '测试任务没有成功注册。');
      await API.unregisterTaskAsync(name);
      assertResult(!(await TaskManager.isTaskRegisteredAsync(name)), '注销后仍显示已注册。');
      return '注册：true；注销：false';
    } finally {
      if (await TaskManager.isTaskRegisteredAsync(name)) await API.unregisterTaskAsync(name);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用启用对应原生后台模块的独立开发版 Demo。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「注销指定测试任务」。"}</Text>
        <Text>{"2. 查看「执行结果」中的调度状态、选项或事件。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"注销指定测试任务"}>
        <ActionButton
          label={"注销指定测试任务"}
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
