import { Text } from 'react-native';
import * as API from 'expo-router';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "注册监听后 emit 触发 1 次回调，调用 remove() 退订后再次 emit 不再触发（总计数保持 1）。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const events = API.unstable_navigationEvents;
    let count = 0;
    const remove = events.addListener('pageFocused', () => { count++; });
    const payload = { pathname: '/router-lab/event-sample', segments: ['router-lab'], screenId: 'expo-demo', params: {} };
    try {
      events.emit('pageFocused', payload);
    } finally {
      remove();
    }
    events.emit('pageFocused', payload);
    assertResult(count === 1, '监听退订前后计数错误。');
    return '事件回调数量：' + count;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用项目 Demo，从路由导航模块进入此用例。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「注册并移除导航事件监听」。"}</Text>
        <Text>{"2. 查看「执行结果」中的路由状态或字段回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"注册并移除导航事件监听"}>
        <ActionButton
          label={"注册并移除导航事件监听"}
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
