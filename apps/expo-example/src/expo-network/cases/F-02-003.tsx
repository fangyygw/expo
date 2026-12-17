import { Text } from 'react-native';
import * as API from 'expo-network';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { useNetworkObservation } from '../networkChecks';

const expected = "对照订阅收到有效的网络变更。 已退订订阅回调数为 0。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const observeNetworkChange = useNetworkObservation();
  async function verify() {
    let removedCalls = 0;
    const removed = API.addNetworkStateListener(() => { removedCalls++; });
    removed.remove();

    const event = await observeNetworkChange();
    assertResult(removedCalls === 0, '退订后的监听仍收到 ' + removedCalls + ' 次事件。');

    return '收到网络变更：' + JSON.stringify(event) + '；已退订回调：0';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用可在前台打开快捷网络面板的设备。测试前保持网络稳定。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「验证网络退订」。代码立即移除第一组订阅，再保留对照订阅。"}</Text>
        <Text>{"2. 在 25 秒内断开所有网络，或者从 Wi-Fi 切换至移动网络。返回后核对「执行结果」。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"验证网络退订"}>
        <ActionButton
          label={"验证网络退订"}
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
