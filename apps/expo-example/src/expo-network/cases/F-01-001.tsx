import { Platform, Text } from 'react-native';
import * as API from 'expo-network';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { checkNetworkState } from '../networkChecks';

const expected = "网络类型属于枚举，联网字段是可选布尔值。鸿蒙没有默认网络时为 NONE，两个联网字段均为 false。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const value = await API.getNetworkStateAsync();
    checkNetworkState(value);
    if (String(Platform.OS) === 'harmony') {
      assertResult(value.type !== undefined && typeof value.isConnected === 'boolean' && typeof value.isInternetReachable === 'boolean', '鸿蒙返回字段不完整。');
    }
    return JSON.stringify(value);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"先连接 Wi-Fi。测试断网时，也需要关闭移动数据。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取当前网络状态」，查看 type、isConnected 和 isInternetReachable。"}</Text>
        <Text>{"2. 关闭 Wi-Fi 和移动数据后再次读取；恢复设置后复测。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取当前网络状态"}>
        <ActionButton
          label={"读取当前网络状态"}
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
