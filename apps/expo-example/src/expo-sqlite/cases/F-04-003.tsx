import { Text } from 'react-native';
import * as API from 'expo-sqlite';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withDatabase } from '../sqliteFixtures';

const expected = "返回样例行；列别名为 value。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withDatabase(async (db) => {
      const statement = await db.prepareAsync('SELECT label AS value FROM sample WHERE id = ?');
      try {
        const result = await statement.executeAsync<{ value: string }>([1]);
        const row = await result.getFirstAsync();
        assertResult(row?.value === '示例', '预编译语句回读错误。');
        const columns = await statement.getColumnNamesAsync();
        assertResult(columns.length === 1 && columns[0] === 'value', '列别名不符。');
        return 'value：' + row.value;
      } finally {
        await statement.finalizeAsync();
      }
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在测试包运行。用例使用独立的内存库或本次创建的临时数据库。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「getColumnNamesAsync」。程序创建隔离数据并调用 SQLiteStatement.getColumnNamesAsync。"}</Text>
        <Text>{"2. 在「执行结果」核对回读或拒绝结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"getColumnNamesAsync"}>
        <ActionButton
          label={"getColumnNamesAsync"}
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
