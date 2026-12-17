import { Text } from 'react-native';
import * as API from 'expo-network';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { checkNetworkState } from '../networkChecks';

const expected = "Hook 的 type、isConnected、isInternetReachable 与主动查询一致。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const current = API.useNetworkState();
  async function verify() {
    const direct = await API.getNetworkStateAsync();
    checkNetworkState(current);
    checkNetworkState(direct);
    assertResult(current.type === direct.type && current.isConnected === direct.isConnected && current.isInternetReachable === direct.isInternetReachable, 'Hook 和即时查询不一致。');
    return 'Hook：' + JSON.stringify(current) + '\n即时查询：' + JSON.stringify(direct);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"进入用例后等待网络稳定，执行按钮时不切换网络。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「核对实时网络 Hook」，记录 Hook 当前值和主动查询值。"}</Text>
        <Text>{"2. 切换网络，等待状态稳定后再次读取，比较前后 type。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"核对实时网络 Hook"}>
        <ActionButton
          label={"核对实时网络 Hook"}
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
