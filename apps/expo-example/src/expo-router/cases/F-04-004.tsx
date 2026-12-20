import { Text } from 'react-native';
import * as API from 'expo-router';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "isEnabled() 返回布尔值，调用 enable() 后状态确认为 true（显示变化前后状态）。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const before = API.unstable_navigationEvents.isEnabled();
    API.unstable_navigationEvents.enable();
    const after = API.unstable_navigationEvents.isEnabled();
    assertResult(typeof before === 'boolean' && after, '导航开关返回类型或状态错误。');
    return before + ' → ' + after;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用项目 Demo，从路由导航模块进入此用例。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取导航分析开关」。"}</Text>
        <Text>{"2. 查看「执行结果」中的路由状态或字段回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取导航分析开关"}>
        <ActionButton
          label={"读取导航分析开关"}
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
