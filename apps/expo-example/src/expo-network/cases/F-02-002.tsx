import { Text } from 'react-native';
import * as API from 'expo-network';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { useNetworkObservation } from '../networkChecks';

const expected = "对照订阅收到有效的网络变更。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const observeNetworkChange = useNetworkObservation();
  async function verify() {
    const event = await observeNetworkChange();

    return '收到网络变更：' + JSON.stringify(event);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用可在前台打开快捷网络面板的设备。测试前保持网络稳定。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「等待网络切换事件」。代码开始监听。"}</Text>
        <Text>{"2. 在 25 秒内断开所有网络，或者从 Wi-Fi 切换至移动网络。返回后核对「执行结果」。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"等待网络切换事件"}>
        <ActionButton
          label={"等待网络切换事件"}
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
