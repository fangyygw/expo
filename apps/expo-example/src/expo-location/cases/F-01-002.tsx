import { Text } from 'react-native';
import * as API from 'expo-location';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "可用性返回布尔值，且与定位提供器的后台模式字段相同。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const actual = await API.isBackgroundLocationAvailableAsync();
    const provider = await API.getProviderStatusAsync();
    assertResult(typeof actual === 'boolean' && actual === provider.backgroundModeEnabled, '后台支持状态与定位提供器状态不同。');
    return '后台定位可用：' + actual;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用安装了定位模块的测试设备。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「查询后台定位支持」。"}</Text>
        <Text>{"2. 查看「执行结果」，对照当前提供器的 backgroundModeEnabled。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"查询后台定位支持"}>
        <ActionButton
          label={"查询后台定位支持"}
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
