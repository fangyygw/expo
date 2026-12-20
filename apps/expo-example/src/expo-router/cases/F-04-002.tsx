import { Text } from 'react-native';
import * as API from 'expo-router';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "emit('pageFocused', payload) 将 pathname='/router-lab/event-sample' 准确派发给监听回调。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const events = API.unstable_navigationEvents;
    let received: string | undefined;
    const remove = events.addListener('pageFocused', (event) => { received = event.pathname; });
    try {
      events.emit('pageFocused', { pathname: '/router-lab/event-sample', segments: ['router-lab'], screenId: 'expo-demo', params: {} });
      assertResult(received === '/router-lab/event-sample', '事件监听没有收到传入路径。');
      return received;
    } finally {
      remove();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用项目 Demo，从路由导航模块进入此用例。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「发送合成导航事件」。"}</Text>
        <Text>{"2. 查看「执行结果」中的路由状态或字段回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"发送合成导航事件"}>
        <ActionButton
          label={"发送合成导航事件"}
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
