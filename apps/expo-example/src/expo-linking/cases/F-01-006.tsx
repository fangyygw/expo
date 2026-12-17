import { Text } from 'react-native';
import * as API from 'expo-linking';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "返回 true，表示当前 Demo 定义了自定义协议。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const value = API.hasCustomScheme();
    assertResult(value === true, 'Demo 未检测到自定义协议。');
    return 'hasCustomScheme：true';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"运行包含 expoexample scheme 的独立 Demo。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「查询自定义协议」，程序调用 hasCustomScheme。"}</Text>
        <Text>{"2. 在「执行结果」核对返回。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"查询自定义协议"}>
        <ActionButton
          label={"查询自定义协议"}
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
