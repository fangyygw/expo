import { Text } from 'react-native';
import * as API from 'expo-router';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "原生栈显示该 Screen 节点配置的标题“Expo 栈选项”。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return '请核对 Stack.Screen 设置的标题。';
  }

  return (
    <>
      <API.Stack.Screen options={{ title: "Expo 栈选项" }} />
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用独立 Demo 路由。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 查看当前页顶部导航栏。"}</Text>
        <Text>{"2. 点击「核对屏幕选项」记录人工审核。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"核对屏幕选项"}>
        <ActionButton
          label={"核对屏幕选项"}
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
