import { Text } from 'react-native';
import * as API from 'expo-contacts';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "系统界面返回取消或有效的选择结果。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const result = API.ContactAccessButton.isAvailable();
    assertResult(typeof result === 'boolean', '可用性未返回布尔值。');
    return String(result);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"授权通讯录。涉及写入时只使用程序本次创建的样例记录。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「ContactAccessButton.isAvailable」。"}</Text>
        <Text>{"2. 系统界面打开时，选择测试联系人或点击取消。创建表单只验证取消。"}</Text>
        <Text>{"3. 查看「执行结果」。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"ContactAccessButton.isAvailable"}>
        <ActionButton
          label={"ContactAccessButton.isAvailable"}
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
