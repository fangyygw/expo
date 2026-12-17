import { Text } from 'react-native';
import * as API from 'expo-background-fetch';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "获取到有效状态枚举，平台无状态时允许 null。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const status = await API.getStatusAsync();
    assertResult(status === null || typeof API.BackgroundFetchStatus[status] === 'string', '原生返回了未知状态。');
    return status === null ? 'null（状态无效或不可用）' : API.BackgroundFetchStatus[status];
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用启用对应原生后台模块的独立开发版 Demo。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取后台调度状态」。"}</Text>
        <Text>{"2. 查看「执行结果」中的调度状态、选项或事件。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取后台调度状态"}>
        <ActionButton
          label={"读取后台调度状态"}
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
