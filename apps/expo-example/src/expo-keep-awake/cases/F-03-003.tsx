import { Platform, Text } from 'react-native';
import * as API from 'expo-keep-awake';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "返回 Web Wake Lock 的 release 事件。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'web' || !(await API.isAvailableAsync())) throw new CaseConditionError('此用例需要支持 Wake Lock 的浏览器。');
    const tag = 'expo-demo-awake-listener';
    let released = false;
    await API.activateKeepAwakeAsync(tag);
    try {
      const subscription = API.addListener(tag, ({ state }) => { released ||= state === API.KeepAwakeEventState.RELEASE; });
      try {
        const deadline = Date.now() + 20000;
        while (!released && Date.now() < deadline) await new Promise((resolve) => setTimeout(resolve, 250));
        assertResult(released, '没有收到浏览器释放常亮锁的事件。');
        return 'state：release';
      } finally {
        subscription.remove();
      }
    } finally {
      await API.deactivateKeepAwake(tag);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"仅 Web，浏览器支持 Wake Lock 且当前页面是活动选项卡。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「监听 Web 常亮释放」。"}</Text>
        <Text>{"2. 切换到浏览器的另一选项卡，等待约 2 秒，再切回查看结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"监听 Web 常亮释放"}>
        <ActionButton
          label={"监听 Web 常亮释放"}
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
