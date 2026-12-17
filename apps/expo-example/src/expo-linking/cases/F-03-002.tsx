import { Text } from 'react-native';
import * as API from 'expo-linking';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "操作系统报告打开成功，用户可观察应用跳到首页。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const opened = await API.openURL('expoexample:///');
    assertResult(opened === true, '系统没有打开测试链接。');
    return '系统确认打开。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"运行包含 expoexample scheme 的独立 Demo。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「打开本应用测试深链」。"}</Text>
        <Text>{"2. 观察 Demo 是否导航到首页；从首页重新进入本用例可复测。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"打开本应用测试深链"}>
        <ActionButton
          label={"打开本应用测试深链"}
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
