import { Text } from 'react-native';
import * as API from 'expo-linking';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "没有深链时返回 null，有深链时返回可解析的 URL。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const current = API.useURL();
  async function verify() {
    const value = current;
    assertResult(value === null || (typeof value === 'string' && API.parse(value).scheme), '地址不能解析。');
    return value === null ? 'null（当前没有深链）' : '协议：' + API.parse(value).scheme + '；路径：' + API.parse(value).path;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"运行包含 expoexample scheme 的独立 Demo。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 直接启动 Demo，点击「读取兼容 URL Hook」，记录返回。"}</Text>
        <Text>{"2. 通过系统打开 expoexample:/// 深链进入应用，再次打开本页并核对返回协议。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取兼容 URL Hook"}>
        <ActionButton
          label={"读取兼容 URL Hook"}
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
