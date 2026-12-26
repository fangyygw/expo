import * as Brownfield from 'expo-brownfield';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  '消息监听计数随添加/移除正确递增与归零，sendMessage() 可无报错发送消息负载。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const listenerA = () => {};
    const listenerB = () => {};
    Brownfield.removeAllMessageListeners();
    try {
      const c0 = Brownfield.getMessageListenerCount();
      assertResult(c0 === 0, `清空后监听数应为 0，实际为 ${c0}`);

      const subA = Brownfield.addMessageListener(listenerA);
      Brownfield.addMessageListener(listenerB);
      const c2 = Brownfield.getMessageListenerCount();
      assertResult(c2 === 2, `添加 2 个监听后计数应为 2，实际为 ${c2}`);

      Brownfield.sendMessage({ source: 'expo-example', caseId: 'F-02-001', ts: Date.now() });

      Brownfield.removeMessageListener(listenerB);
      const c1 = Brownfield.getMessageListenerCount();
      assertResult(c1 === 1, `移除 1 个监听后计数应为 1，实际为 ${c1}`);

      subA.remove();
      const cEnd = Brownfield.getMessageListenerCount();
      assertResult(cEnd === 0, `退订后计数应为 0，实际为 ${cEnd}`);

      Brownfield.addMessageListener(listenerA);
      Brownfield.removeAllMessageListeners();
      const cCleared = Brownfield.getMessageListenerCount();
      assertResult(cCleared === 0, `removeAll 后计数应为 0，实际为 ${cCleared}`);

      return `监听计数流转：${c0} → ${c2} → ${c1} → ${cEnd}（removeAll 后=${cCleared}）| sendMessage 发送成功`;
    } finally {
      Brownfield.removeAllMessageListeners();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'跨平台运行（iOS、Android、HarmonyOS），测试结束后自动清理监听器。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「验证消息通道与订阅计数」。'}</Text>
        <Text>{'2. 在 Result 中核对监听器增减计数与 sendMessage 执行结果。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="原生消息订阅计数、注销与发送契约">
        <ActionButton
          label="验证消息通道与订阅计数"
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
