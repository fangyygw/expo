import * as store from 'expo-secure-store';
import { verify } from '../testKey';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "可用的示例宿主应返回 true。";

export default function TestCase() {
  const { run, state } = useCaseResult();

  async function test() {
    const available = await store.isAvailableAsync();
    verify(available === true, 'isAvailableAsync 应返回 true，实际为 ' + String(available));
    return 'isAvailableAsync = true';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用声明支持安全存储的示例宿主。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取安全存储能力」。\n2. 在「执行结果」核对：可用的示例宿主应返回 true。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="读取安全存储能力">
        <ActionButton
          label="读取安全存储能力"
          disabled={state.phase === 'running'}
          onPress={() => void run(test)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}
