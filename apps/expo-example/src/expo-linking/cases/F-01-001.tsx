import { Text } from 'react-native';
import * as API from 'expo-linking';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "协议、路径和中文参数都与固定链接一致。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const value = API.parse('expoexample://host/path?q=%E4%B8%AD%E6%96%87');
    assertResult(value.scheme === 'expoexample' && value.path === 'path' && value.queryParams?.q === '中文', '解析不符。');
    return JSON.stringify(value);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"运行包含 expoexample scheme 的独立 Demo。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「解析中文深链」，程序调用 parse。"}</Text>
        <Text>{"2. 在「执行结果」核对返回。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"解析中文深链"}>
        <ActionButton
          label={"解析中文深链"}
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
