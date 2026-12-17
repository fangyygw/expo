import { Text } from 'react-native';
import * as API from 'expo-router';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "工厂返回可声明 Screen 与 Protected 的路由导航组件。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const navigator = API.unstable_createStandardRouterNavigator(() => null, API.StackRouter);
    assertResult(navigator && typeof navigator.Screen === 'function' && typeof navigator.Protected === 'function', '标准导航工厂返回值结构不符。');
    return '创建了具有 Screen 和 Protected 的导航器。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用独立 Expo Router 测试应用。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「创建标准路由导航器」。"}</Text>
        <Text>{"2. 在「执行结果」核对调用返回或原生行为。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"创建标准路由导航器"}>
        <ActionButton
          label={"创建标准路由导航器"}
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
