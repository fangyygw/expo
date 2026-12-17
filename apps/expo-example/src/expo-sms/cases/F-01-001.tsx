import { Text } from 'react-native';
import * as API from 'expo-sms';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "返回布尔值，false 表示当前环境没有短信界面。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const value = await API.isAvailableAsync();
    assertResult(typeof value === 'boolean', '可用性不是布尔值。');
    return 'isAvailableAsync：' + value;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在移动端测试包运行；无短信应用、iOS 模拟器和 Web 可能返回 false。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「检查短信服务」。"}</Text>
        <Text>{"2. 查看「执行结果」的布尔值。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"检查短信服务"}>
        <ActionButton
          label={"检查短信服务"}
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
