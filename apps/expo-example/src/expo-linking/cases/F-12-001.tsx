import { Text } from 'react-native';
import * as API from 'expo-linking';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "固定样例经生成和解析后值不变。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const original = '中文 a+b';
    const url = API.createURL('verification', { scheme: 'expoexample', queryParams: { value: original } });
    const actual = API.parse(url);
    assertResult(actual.queryParams?.value === original, '还原参数与原始输入不同。');
    return url;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"运行包含 expoexample scheme 的独立 Demo。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「验证中文、加号与空格」。"}</Text>
        <Text>{"2. 查看「执行结果」中的编码结果以及自动判定。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"验证中文、加号与空格"}>
        <ActionButton
          label={"验证中文、加号与空格"}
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
