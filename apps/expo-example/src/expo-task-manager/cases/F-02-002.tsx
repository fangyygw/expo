import { Text } from 'react-native';
import * as API from 'expo-task-manager';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withTask } from '../taskFixtures';

const expected = '已注册任务回读 minimumInterval 为 120，未注册的未知任务返回 null。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withTask(async (name) => {
      const unknownName = 'expo-example.task.not-defined';
      const config = await API.getTaskOptionsAsync<{ minimumInterval: number } | null>(name);
      assertResult(config?.minimumInterval === 120, `注册参数读回错误：${JSON.stringify(config)}。`);
      const missing = await API.getTaskOptionsAsync<Record<string, unknown> | null>(unknownName);
      assertResult(missing === null, `未知任务参数应返回 null，实际为 ${JSON.stringify(missing)}。`);
      return [
        `1. getTaskOptionsAsync("${name}") => ${JSON.stringify(config)}`,
        `2. getTaskOptionsAsync("${unknownName}") => null`,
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
        <Text>{'1. 点击下方「读取任务注册参数」按钮。'}</Text>
        <Text>{'2. 查看「执行结果」中的回读参数与空值断言日志，确认 Result 自动判定为 PASS。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="读取任务注册参数">
        <ActionButton
          label="读取任务注册参数"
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
