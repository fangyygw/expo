import { Text } from 'react-native';
import * as API from 'expo-router';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "原生导航栏显示“Expo 标题样例”。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return '请核对 Stack.Screen.Title 指定的标题。';
  }

  return (
    <>
      <API.Stack.Screen><API.Stack.Screen.Title>Expo 标题样例</API.Stack.Screen.Title></API.Stack.Screen>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用独立 Demo 路由。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 打开页面后观察顶部原生导航栏。"}</Text>
        <Text>{"2. 点击「检查屏幕标题组件」，按显示结果人工审核。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"检查屏幕标题组件"}>
        <ActionButton
          label={"检查屏幕标题组件"}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} manual ready={state.phase === "success"} />
      </Panel>
    </>
  );
}
