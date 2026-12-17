import { Text } from 'react-native';
import * as API from 'expo-task-manager';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withTask } from '../taskFixtures';

const expected = "已注册测试任务为 true，未知的任务为 false。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withTask(async (name) => {
      const known = await API.isTaskRegisteredAsync(name);
      const unknown = await API.isTaskRegisteredAsync('expo-example.task.not-defined');
      assertResult(known && !unknown, '已注册状态不符合预期。');
      return '测试任务：true；未知：false';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用已配置后台任务的开发版 Demo。此用例只使用专用任务标识。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「区分已注册和未知标识」。"}</Text>
        <Text>{"2. 查看「执行结果」中的任务状态和配置断言。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"区分已注册和未知标识"}>
        <ActionButton
          label={"区分已注册和未知标识"}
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
