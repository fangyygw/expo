import { Platform, Text } from 'react-native';
import * as API from 'expo-background-task';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "iOS 创建可移除的到期订阅。系统调度到期才会派发事件。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'ios') throw new CaseConditionError('到期监听由 iOS 后台执行器提供。');
    let count = 0;
    const subscription = API.addExpirationListener(() => { count++; });
    try {
      assertResult(typeof subscription.remove === 'function', '订阅缺少 remove。');
      return '已登记到期监听，当前回调数：' + count + '。系统到期事件须在实际后台时限中采集。';
    } finally {
      subscription.remove();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用启用对应原生后台模块的独立开发版 Demo。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「监听 iOS 调度到期」。"}</Text>
        <Text>{"2. 查看「执行结果」中的调度状态、选项或事件。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"监听 iOS 调度到期"}>
        <ActionButton
          label={"监听 iOS 调度到期"}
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
