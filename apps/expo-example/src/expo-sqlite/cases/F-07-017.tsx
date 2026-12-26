import { Text } from 'react-native';
import * as API from 'expo-sqlite';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withKeyValueStore } from '../sqliteFixtures';

const expected = '批量写入 key-a、key-b 后调用 multiRemove(["key-a","key-b"])，键数从 2 降为 0。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withKeyValueStore(async (store) => {
      await store.multiSet([['key-a', '样例 A'], ['key-b', '样例 B']]);
      const before = await store.getLengthAsync();
      await store.multiRemove(['key-a', 'key-b']);
      const after = await store.getLengthAsync();
      assertResult(before === 2 && after === 0, '仍存在未移除的测试键。');
      return 'multiRemove(["key-a","key-b"]) 键数变化：' + before + ' → ' + after;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在测试包运行。用例使用独立的内存库或本次创建的临时数据库。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「KV multiRemove」。程序创建隔离数据并调用 SQLiteStorage.multiRemove。"}</Text>
        <Text>{"2. 在「执行结果」核对回读或拒绝结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"KV multiRemove"}>
        <ActionButton
          label={"KV multiRemove"}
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
