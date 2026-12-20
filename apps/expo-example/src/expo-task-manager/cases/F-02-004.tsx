import { Text } from 'react-native';
import * as API from 'expo-task-manager';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withTask } from '../taskFixtures';

const expected = '任务状态由 true 变为 false，注销后 getTaskOptionsAsync 返回 null，且不影响其他任务。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withTask(async (name) => {
      const before = await API.isTaskRegisteredAsync(name);
      assertResult(before === true, '注销前任务应处于已注册状态。');
      await API.unregisterTaskAsync(name);
      const after = await API.isTaskRegisteredAsync(name);
      assertResult(after === false, '注销后任务仍显示已注册。');
      const optionsAfter = await API.getTaskOptionsAsync<Record<string, unknown> | null>(name);
      assertResult(optionsAfter === null, '注销后仍能读到任务参数。');
      return [
        `1. 注销前 isTaskRegisteredAsync("${name}") => ${before}`,
        '2. 调用 unregisterTaskAsync 完成',
        `3. 注销后 isTaskRegisteredAsync => ${after}，getTaskOptionsAsync => null`,
      ].join('\n');
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'已安装包含后台任务模块的示例应用，且专用测试任务当前未被占用。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击下方「注销单个测试任务」按钮。'}</Text>
        <Text>{'2. 查看「执行结果」中的状态流转（true → false）与参数清理日志，确认 Result 自动判定为 PASS。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="注销单个测试任务">
        <ActionButton
          label="注销单个测试任务"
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
