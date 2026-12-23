import { Text } from 'react-native';
import * as API from 'expo-router';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "调用 SplashScreen.preventAutoHideAsync() 返回布尔值（或无原生模块时为 undefined）且不重现启动遮罩，Result 自动判定为 PASS。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const value = await API.SplashScreen.preventAutoHideAsync();
    assertResult(value === undefined || typeof value === 'boolean', '返回值不是布尔值或 undefined。');
    await API.SplashScreen.hideAsync();
    return '启动后调用结果：' + String(value) + '。冷启动留屏效果由宿主入口验证。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用独立 Expo Router 测试应用。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「启动屏兼容入口 preventAutoHideAsync」。"}</Text>
        <Text>{"2. 在「执行结果」核对调用返回或原生行为。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"启动屏兼容入口 preventAutoHideAsync"}>
        <ActionButton
          label={"启动屏兼容入口 preventAutoHideAsync"}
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
