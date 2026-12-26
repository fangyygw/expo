import { Text } from 'react-native';
import * as API from 'expo-sqlite';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withKeyValueStore } from '../sqliteFixtures';

const expected = 'setItemAsync 先写入 "中文值"，再用函数更新器 (old) => old + "-更新" 更新为 "中文值-更新"。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withKeyValueStore(async (store) => {
      await store.setItemAsync('key-a', '中文值');
      const first = await store.getItemAsync('key-a');
      assertResult(first === '中文值', '值未持久化。');
      await store.setItemAsync('key-a', (old) => old + '-更新');
      const updated = await store.getItemAsync('key-a');
      assertResult(updated === '中文值-更新', '回调更新没有生效。');
      return 'setItemAsync("key-a")：' + JSON.stringify(first) + ' → ' + JSON.stringify(updated);
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在测试包运行。用例使用独立的内存库或本次创建的临时数据库。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「KV setItemAsync」。程序创建隔离数据并调用 SQLiteStorage.setItemAsync。"}</Text>
        <Text>{"2. 在「执行结果」核对回读或拒绝结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"KV setItemAsync"}>
        <ActionButton
          label={"KV setItemAsync"}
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
