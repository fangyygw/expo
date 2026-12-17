import { Text } from 'react-native';
import * as API from 'expo-task-manager';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "返回布尔值。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const value = await API.isAvailableAsync();
    assertResult(typeof value === 'boolean', '可用性不是布尔值。');
    return String(value);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用已配置后台任务的开发版 Demo。此用例只使用专用任务标识。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「检查后台任务管理能力」。"}</Text>
        <Text>{"2. 查看「执行结果」中的任务状态和配置断言。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"检查后台任务管理能力"}>
        <ActionButton
          label={"检查后台任务管理能力"}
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
