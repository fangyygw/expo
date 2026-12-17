import { Text } from 'react-native';
import * as API from 'expo-sqlite';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withDatabase, expectRejection } from '../sqliteFixtures';

const expected = "提交保留 id 2，故意抛错的事务不保留 id 3。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withDatabase(async (db) => {
      await db.withTransactionAsync(async () => { await db.runAsync("INSERT INTO sample VALUES (2, '提交')"); });
      await expectRejection(async () => {
        await db.withTransactionAsync(async () => {
          await db.runAsync("INSERT INTO sample VALUES (3, '回滚')");
          throw new Error('测试回滚');
        });
      });
      const rows = await db.getAllAsync<{ id: number }>('SELECT id FROM sample ORDER BY id');
      assertResult(rows.length === 2 && rows[1]?.id === 2, '提交或回滚结果错误。');
      return '最终 ID：' + rows.map((row) => row.id).join('、');
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在测试包运行。用例使用独立的内存库或本次创建的临时数据库。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「withTransactionAsync」。程序创建隔离数据并调用 SQLiteDatabase.withTransactionAsync。"}</Text>
        <Text>{"2. 在「执行结果」核对回读或拒绝结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"withTransactionAsync"}>
        <ActionButton
          label={"withTransactionAsync"}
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
