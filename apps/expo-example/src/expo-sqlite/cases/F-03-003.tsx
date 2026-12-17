import { Text } from 'react-native';
import * as API from 'expo-sqlite';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withDatabase } from '../sqliteFixtures';

const expected = "两种参数方式均遍历到 id 1。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withDatabase(async (db) => {
      const a: number[] = [];
      const b: number[] = [];
      for await (const row of db.getEachAsync<{ id: number }>('SELECT id FROM sample WHERE id >= ?', [1])) a.push(row.id);
      for await (const row of db.getEachAsync<{ id: number }>('SELECT id FROM sample WHERE id >= ?', 1)) b.push(row.id);
      assertResult(a.length === 1 && a[0] === 1 && b.length === 1 && b[0] === 1, '迭代结果错误。');
      return '数组绑定：' + a + '，分散绑定：' + b;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在测试包运行。用例使用独立的内存库或本次创建的临时数据库。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「getEachAsync」。程序创建隔离数据并调用 SQLiteDatabase.getEachAsync。"}</Text>
        <Text>{"2. 在「执行结果」核对回读或拒绝结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"getEachAsync"}>
        <ActionButton
          label={"getEachAsync"}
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
