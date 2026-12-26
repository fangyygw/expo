import { Text } from 'react-native';
import * as API from 'expo-sqlite';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withKeyValueStore } from '../sqliteFixtures';

const expected = '调用 multiSet 写入 key-a="样例 A"、key-b="样例 B"，逐一回读均与写入值一致。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withKeyValueStore(async (store) => {
      await store.multiSet([['key-a', '样例 A'], ['key-b', '样例 B']]);
      const a = await store.getItemAsync('key-a');
      const b = await store.getItemAsync('key-b');
      assertResult(a === '样例 A' && b === '样例 B', '批量写入的值错误。');
      return 'multiSet 回读：key-a=' + JSON.stringify(a) + '，key-b=' + JSON.stringify(b);
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在测试包运行。用例使用独立的内存库或本次创建的临时数据库。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「KV multiSet」。程序创建隔离数据并调用 SQLiteStorage.multiSet。"}</Text>
        <Text>{"2. 在「执行结果」核对回读或拒绝结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"KV multiSet"}>
        <ActionButton
          label={"KV multiSet"}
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
