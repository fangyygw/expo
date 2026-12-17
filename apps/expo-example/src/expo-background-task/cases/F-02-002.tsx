import { Text } from 'react-native';
import * as API from 'expo-background-task';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import * as TaskManager from 'expo-task-manager';
import { registrationProbes } from '../../backgroundTestTasks';

const expected = "开发模式下请求触发已注册的测试工作，并返回 true。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (!__DEV__) throw new CaseConditionError('仅开发模式支持手动触发后台工作。');
    const name = registrationProbes.worker;
    const tasks = await TaskManager.getRegisteredTasksAsync();
    if (tasks.length) throw new CaseConditionError('请在没有其他注册任务的独立 Demo 中执行。');
    try {
      await API.registerTaskAsync(name, { minimumInterval: 120 });
      assertResult(await TaskManager.isTaskRegisteredAsync(name), '测试注册没有生效。');
      const triggered = await API.triggerTaskWorkerForTestingAsync();
      assertResult(triggered === true, '调度接口没有接受触发。');
      return '已触发测试任务，此结果验证调度请求，周期系统唤醒另由手动场景验收。';
    } finally {
      await API.unregisterTaskAsync(name);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用启用对应原生后台模块的独立开发版 Demo。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「触发开发版后台工作」。"}</Text>
        <Text>{"2. 查看「执行结果」中的调度状态、选项或事件。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"触发开发版后台工作"}>
        <ActionButton
          label={"触发开发版后台工作"}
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
