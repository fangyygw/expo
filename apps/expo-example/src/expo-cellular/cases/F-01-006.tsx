import { Platform, Text } from 'react-native';
import * as API from 'expo-cellular';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "返回布尔值，能力不可用时允许 null。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android') throw new CaseConditionError('当前平台未提供 Android SIP 能力查询。');
    const value = await API.allowsVoipAsync();
    assertResult(value === null || typeof value === 'boolean', 'VoIP 返回值类型无效。');
    return 'VoIP 能力：' + String(value);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"仅支持相应 SIP API 的 Android 环境。此接口已弃用。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「查询兼容 VoIP 能力」。"}</Text>
        <Text>{"2. 在「执行结果」核对布尔值或 null。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"查询兼容 VoIP 能力"}>
        <ActionButton
          label={"查询兼容 VoIP 能力"}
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
