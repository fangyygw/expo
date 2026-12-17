import { Text } from 'react-native';
import * as API from 'expo-sqlite';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withDatabase } from '../sqliteFixtures';

const expected = "数组、分散和命名绑定均生效。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withDatabase(async (db) => {
      const first = await db.runAsync('INSERT INTO sample VALUES (?, ?)', [2, '参数数组']);
      const second = await db.runAsync('INSERT INTO sample VALUES (?, ?)', 3, '分开传参');
      const named = await db.runAsync('UPDATE sample SET label = $text WHERE id = $id', { $text: '命名参数', $id: 1 });
      assertResult(first.lastInsertRowId === 2 && second.lastInsertRowId === 3 && named.changes === 1, '绑定结果错误。');
      return '新增 ID 2 和 3，命名更新影响 1 行。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在测试包运行。用例使用独立的内存库或本次创建的临时数据库。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「runAsync」。程序创建隔离数据并调用 SQLiteDatabase.runAsync。"}</Text>
        <Text>{"2. 在「执行结果」核对回读或拒绝结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"runAsync"}>
        <ActionButton
          label={"runAsync"}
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
