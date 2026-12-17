import * as store from 'expo-secure-store';
import { withTestKey, verify } from '../testKey';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "读回「中文-42」，删除后查询返回 null。";

export default function TestCase() {
  const { run, state } = useCaseResult();

  async function test() {
    return withTestKey(async (key, sample) => {
      await store.setItemAsync(key, sample);
      verify(store.getItem(key) === sample, '同步读回值与样本不同');
      await store.deleteItemAsync(key);
      verify((await store.getItemAsync(key)) === null, '删除后未返回 null');
      return '同步读回值匹配，删除后为 null';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用带安全存储模块的示例宿主。页面生成临时键，样本为「中文-42」。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「验证临时值往返」。程序依次异步写入、同步读回和异步删除。\n2. 在「执行结果」核对读回是否匹配，以及删除后是否返回 null。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="验证临时值往返">
        <ActionButton
          label="验证临时值往返"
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
