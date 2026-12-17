import { Text } from 'react-native';
import * as API from 'expo-linking';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "已注册的测试链接返回布尔值，当前 Demo 应能打开它。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const supported = await API.canOpenURL('expoexample:///');
    assertResult(supported === true, '系统未报告已登记的协议。');
    return 'expoexample:/// 可打开';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"运行包含 expoexample scheme 的独立 Demo。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「查询深链处理能力」，程序调用 canOpenURL。"}</Text>
        <Text>{"2. 在「执行结果」核对返回。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"查询深链处理能力"}>
        <ActionButton
          label={"查询深链处理能力"}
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
