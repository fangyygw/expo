import { Text } from 'react-native';
import * as API from 'expo-task-manager';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withTask } from '../taskFixtures';

const expected = '已注册测试任务返回 true，未注册的未知标识返回 false。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withTask(async (name) => {
      const unknownName = 'expo-example.task.not-defined';
      const known = await API.isTaskRegisteredAsync(name);
      const unknown = await API.isTaskRegisteredAsync(unknownName);
      assertResult(known === true && unknown === false, '已注册状态判定不符合预期。');
      return [
        `1. isTaskRegisteredAsync("${name}") => ${known}`,
        `2. isTaskRegisteredAsync("${unknownName}") => ${unknown}`,
        '3. 用例结束后已在 finally 中自动注销该测试任务。',
      ].join('\n');
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'已安装包含后台任务模块的示例应用，且专用测试任务当前未被占用。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击下方「区分已注册和未知标识」按钮。'}</Text>
        <Text>{'2. 查看「执行结果」中的状态对比日志，确认 Result 自动判定为 PASS。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="区分已注册和未知标识">
        <ActionButton
          label="区分已注册和未知标识"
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
