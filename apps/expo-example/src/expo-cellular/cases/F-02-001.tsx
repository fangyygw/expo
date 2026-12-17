import { Text } from 'react-native';
import * as API from 'expo-cellular';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "status 为合法枚举，granted 与 status 一致，canAskAgain 为布尔值。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const value = await API.getPermissionsAsync();
    assertResult(
      ['granted', 'denied', 'undetermined'].includes(value.status) &&
        value.granted === (value.status === 'granted') &&
        typeof value.canAskAgain === 'boolean',
      '权限字段不符合约定：' + JSON.stringify(value)
    );
    return JSON.stringify(value);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用当前设备。鸿蒙实现返回宿主固定授权状态。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取电话状态权限」。"}</Text>
        <Text>{"2. 查看「执行结果」中的 status、granted 和 canAskAgain，读取过程不会发起授权。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取电话状态权限"}>
        <ActionButton
          label={"读取电话状态权限"}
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
