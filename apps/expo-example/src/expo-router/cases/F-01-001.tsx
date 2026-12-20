import { Text } from 'react-native';
import * as API from 'expo-router';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "usePathname() 返回以 /case/ 开头的当前用例路径。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const value = API.usePathname();
  async function verify() {
    assertResult(value.startsWith('/case/'), '路径没有匹配当前用例。');
    return value;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用项目 Demo，从路由导航模块进入此用例。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取当前路径」。"}</Text>
        <Text>{"2. 查看「执行结果」中的路由状态或字段回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取当前路径"}>
        <ActionButton
          label={"读取当前路径"}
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
