import { Text } from 'react-native';
import * as API from 'expo-sqlite';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withKeyValueStore } from '../sqliteFixtures';

const expected = '写入 key-a="样例" 后调用 multiGet(["key-a","key-b"]) 返回 [["key-a","样例"],["key-b",null]]。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withKeyValueStore(async (store) => {
      await store.setItemAsync('key-a', '样例');
      const pairs = await store.multiGet(['key-a', 'key-b']);
      assertResult(pairs.length === 2 && pairs[0]?.[1] === '样例' && pairs[1]?.[1] === null, '批量回读结果错误。');
      return 'multiGet(["key-a","key-b"]) = ' + JSON.stringify(pairs);
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在测试包运行。用例使用独立的内存库或本次创建的临时数据库。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「KV multiGet」。程序创建隔离数据并调用 SQLiteStorage.multiGet。"}</Text>
        <Text>{"2. 在「执行结果」核对回读或拒绝结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"KV multiGet"}>
        <ActionButton
          label={"KV multiGet"}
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
