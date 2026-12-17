import { Text } from 'react-native';
import * as API from 'expo-linking';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "冷启动地址有值时，解析后协议相同。无地址时所有字段为 null。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const url = await API.getInitialURL();
    const value = await API.parseInitialURLAsync();
    if (url === null) {
      assertResult([value.path, value.scheme, value.hostname, value.queryParams].every((item) => item === null), '没有初始地址却返回非空字段。');
    } else {
      assertResult(typeof value.scheme === 'string' && url.startsWith(value.scheme + ':'), '启动协议解析不一致。');
    }
    return '协议：' + value.scheme + '；路径：' + value.path;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"运行包含 expoexample scheme 的独立 Demo。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「解析首次启动地址」，程序调用 parseInitialURLAsync。"}</Text>
        <Text>{"2. 在「执行结果」核对返回。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"解析首次启动地址"}>
        <ActionButton
          label={"解析首次启动地址"}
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
