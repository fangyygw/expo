import { Text } from 'react-native';
import * as API from 'expo-task-manager';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withTask } from '../taskFixtures';

const expected = "已登记配置回读 minimumInterval 120。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withTask(async (name) => {
      const config = await API.getTaskOptionsAsync<{ minimumInterval: number }>(name);
      assertResult(config?.minimumInterval === 120, '注册参数读回错误。');
      return 'minimumInterval：' + config.minimumInterval;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用已配置后台任务的开发版 Demo。此用例只使用专用任务标识。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取任务注册参数」。"}</Text>
        <Text>{"2. 查看「执行结果」中的任务状态和配置断言。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取任务注册参数"}>
        <ActionButton
          label={"读取任务注册参数"}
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
