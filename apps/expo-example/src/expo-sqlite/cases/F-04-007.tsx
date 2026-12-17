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
      const statement = db.prepareSync('SELECT label AS value FROM sample WHERE id = ?');
      try {
        const result = statement.executeSync<{ value: string }>([1]);
        const row = result.getFirstSync();
        assertResult(row?.value === '示例', '预编译语句回读错误。');
        const columns = statement.getColumnNamesSync();
        assertResult(columns.length === 1 && columns[0] === 'value', '列别名不符。');
        return 'value：' + row.value;
      } finally {
        statement.finalizeSync();
      }
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在测试包运行。用例使用独立的内存库或本次创建的临时数据库。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「getColumnNamesSync」。程序创建隔离数据并调用 SQLiteStatement.getColumnNamesSync。"}</Text>
        <Text>{"2. 在「执行结果」核对回读或拒绝结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"getColumnNamesSync"}>
        <ActionButton
          label={"getColumnNamesSync"}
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
