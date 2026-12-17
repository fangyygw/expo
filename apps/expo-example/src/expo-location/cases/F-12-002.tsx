import { Text } from 'react-native';
import * as API from 'expo-location';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "返回布尔值，与系统定位开关一致。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const value = await API.hasServicesEnabledAsync();
    assertResult(typeof value === 'boolean', '服务状态不是布尔值。');
    return '定位服务启用：' + value;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用安装了定位模块的测试设备。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「检查系统定位开关」，记下返回值。"}</Text>
        <Text>{"2. 在系统设置切换定位开关，回到页面重新读取。验完恢复原设置。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"检查系统定位开关"}>
        <ActionButton
          label={"检查系统定位开关"}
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
