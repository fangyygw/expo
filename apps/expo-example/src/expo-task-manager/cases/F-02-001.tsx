import { Text } from 'react-native';
import * as API from 'expo-task-manager';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withTask } from '../taskFixtures';

const expected = '注册专用测试任务后，getRegisteredTasksAsync 仅返回一条匹配记录且包含 taskName、taskType 与 options，结束后自动清理。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withTask(async (name) => {
      const all = await API.getRegisteredTasksAsync();
      const found = all.filter((item) => item.taskName === name);
      assertResult(found.length === 1, `期望找到 1 条任务记录，实际为 ${found.length} 条。`);
      const item = found[0];
      assertResult(
        typeof item?.taskType === 'string' && item.taskType.length > 0,
        '任务记录缺少有效的 taskType 字段。'
      );
      assertResult(
        item.options?.minimumInterval === 120,
        `任务选项 minimumInterval 期望 120，实际为 ${String(item.options?.minimumInterval)}。`
      );
      return [
        `1. 已临时注册任务：${name}`,
        `2. getRegisteredTasksAsync 总数：${all.length}，匹配条数：${found.length}`,
        `3. 匹配记录：taskType=${item.taskType}, options=${JSON.stringify(item.options)}`,
        '4. 用例结束后已在 finally 中自动注销该测试任务。',
      ].join('\n');
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'已安装包含后台任务模块的示例应用，且专用测试任务当前未被占用。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击下方「枚举已注册任务」按钮（用例会自动注册临时任务、枚举校验并在结束时自动清理）。'}</Text>
        <Text>{'2. 查看「执行结果」中的步骤日志与记录详情，确认 Result 自动判定为 PASS。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="枚举已注册任务">
        <ActionButton
          label="枚举已注册任务"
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
