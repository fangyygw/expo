import { Text } from 'react-native';
import * as API from 'expo-router';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "运行阶段调用遵守返回类型，实际冷启动交给启动流程点测。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const result = await API.SplashScreen.hideAsync();
    assertResult(result === undefined, '隐藏操作意外返回数据。');
    return '隐藏调用已完成。启动封面在进入用例前已打开，冷启动效果由宿主入口验证。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用独立 Expo Router 测试应用。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「启动屏兼容入口 hideAsync」。"}</Text>
        <Text>{"2. 在「执行结果」核对调用返回或原生行为。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"启动屏兼容入口 hideAsync"}>
        <ActionButton
          label={"启动屏兼容入口 hideAsync"}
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
