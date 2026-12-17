import { Text } from 'react-native';
import * as API from 'expo-sqlite';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { temporaryName } from '../sqliteFixtures';

const expected = "通过传入的事务对象写入并回读，提交后主连接可见。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const name = temporaryName();
    const db = await API.openDatabaseAsync(name);
    try {
      await db.execAsync('CREATE TABLE sample (id INTEGER PRIMARY KEY)');
      await db.withExclusiveTransactionAsync(async (tx) => {
        await tx.runAsync('INSERT INTO sample VALUES (?)', 42);
        const inside = await tx.getFirstAsync<{ id: number }>('SELECT id FROM sample');
        assertResult(inside?.id === 42, '事务对象无法读回写入行。');
      });
      const row = await db.getFirstAsync<{ id: number }>('SELECT id FROM sample');
      assertResult(row?.id === 42, '提交后主连接读不到新行。');
      return '事务内和提交后均读到 42。';
    } finally {
      await db.closeAsync();
      await API.deleteDatabaseAsync(name);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在测试包运行。用例使用独立的内存库或本次创建的临时数据库。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「运行独占事务」。程序创建隔离数据并调用 SQLiteDatabase.withExclusiveTransactionAsync。"}</Text>
        <Text>{"2. 在「执行结果」核对回读或拒绝结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"运行独占事务"}>
        <ActionButton
          label={"运行独占事务"}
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
