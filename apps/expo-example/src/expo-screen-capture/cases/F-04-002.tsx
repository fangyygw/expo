import { useEffect } from 'react';
import { Platform, Text } from 'react-native';
import * as API from 'expo-screen-capture';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "在系统应用切换器中预览应被模糊，返回应用时可正常查看。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  useEffect(() => () => {
    if (Platform.OS === 'ios') void API.disableAppSwitcherProtectionAsync().catch(console.warn);
  }, []);
  async function verify() {
    if (Platform.OS !== 'ios') {
      throw new CaseConditionError(
        `enableAppSwitcherProtectionAsync 为 iOS 平台特有 API，当前平台（${Platform.OS}）不适用。如需在 Android / HarmonyOS 启用隐私保护，请使用 preventScreenCaptureAsync()。`
      );
    }
    await API.enableAppSwitcherProtectionAsync(0.75);
    return '模糊保护已设置，离开本用例时自动清除。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"仅 iOS 原生支持；Android / HarmonyOS 将显示「条件不满足」。请勿在含真实敏感内容的页面测试。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「显示应用切换器保护」。"}</Text>
        <Text>{"2. 打开系统应用切换器观察 Demo 卡片，再返回。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"显示应用切换器保护"}>
        <ActionButton
          label={"显示应用切换器保护"}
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
