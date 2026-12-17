import { Platform, Text } from 'react-native';
import * as API from 'expo-linking';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "收到带本轮标识的 expoexample scheme URL。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS === 'web') throw new CaseConditionError('使用移动端测试包观测系统深链事件。');
    const stamp = String(Date.now());
    const url = API.createURL('case/F-03-005', {
      scheme: 'expoexample',
      isTripleSlashed: true,
      queryParams: { module: 'expo-linking', demoMarker: stamp },
    });
    let matched = false;
    const subscription = API.addEventListener('url', ({ url: received }) => {
      const parsed = API.parse(received);
      if (parsed.scheme === 'expoexample' && parsed.queryParams?.demoMarker === stamp) matched = true;
    });
    try {
      await API.openURL(url);
      for (let tick = 0; tick < 30 && !matched; tick++) await new Promise((resolve) => setTimeout(resolve, 100));
      assertResult(matched, '没有收到与本轮链接匹配的 URL 事件。');
      return 'scheme 与 demoMarker 均匹配，已移除监听。';
    } finally {
      subscription.remove();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"运行包含 expoexample scheme 的独立 Demo。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「观察深链 URL 事件」，程序调用 addEventListener。"}</Text>
        <Text>{"2. 在「执行结果」核对返回。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"观察深链 URL 事件"}>
        <ActionButton
          label={"观察深链 URL 事件"}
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
