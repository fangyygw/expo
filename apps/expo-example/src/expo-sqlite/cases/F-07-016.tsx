import { Text } from 'react-native';
import * as API from 'expo-sqlite';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withKeyValueStore } from '../sqliteFixtures';

const expected = '批量写入 key-a={"first":1}、key-b={"first":2} 后调用 multiMerge，分别合并 second:3 与 second:4。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withKeyValueStore(async (store) => {
      await store.multiSet([['key-a', '{"first":1}'], ['key-b', '{"first":2}']]);
      await store.multiMerge([['key-a', '{"second":3}'], ['key-b', '{"second":4}']]);
      const a = JSON.parse((await store.getItemAsync('key-a')) ?? '{}');
      const b = JSON.parse((await store.getItemAsync('key-b')) ?? '{}');
      assertResult(a.first === 1 && a.second === 3 && b.first === 2 && b.second === 4, '批量合并结果错误。');
      return 'multiMerge 合并结果 = ' + JSON.stringify({ 'key-a': a, 'key-b': b });
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在测试包运行。用例使用独立的内存库或本次创建的临时数据库。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「KV multiMerge」。程序创建隔离数据并调用 SQLiteStorage.multiMerge。"}</Text>
        <Text>{"2. 在「执行结果」核对回读或拒绝结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"KV multiMerge"}>
        <ActionButton
          label={"KV multiMerge"}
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
