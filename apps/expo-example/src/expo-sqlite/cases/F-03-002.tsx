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
      const colonNamed = await db.runAsync('INSERT INTO sample VALUES (:id, :label)', { ':id': 4, ':label': '冒号参数' });
      const atNamed = await db.runAsync('INSERT INTO sample VALUES (@id, @label)', { '@id': 5, '@label': '艾特参数' });
      const indexed = await db.runAsync('UPDATE sample SET label = ?2 WHERE id = ?1', [5, '索引参数']);
      await db.execAsync('CREATE TABLE typed_vals (id INTEGER PRIMARY KEY, flag INTEGER, big_num INTEGER, raw BLOB)');
      const blob = new Uint8Array([0, 1, 127, 255]);
      const bigIntVal = 9007199254740991;
      await db.runAsync('INSERT INTO typed_vals VALUES (?, ?, ?, ?)', [1, true, bigIntVal, blob]);
      const typed = await db.getFirstAsync<{ flag: number; big_num: number; raw: Uint8Array }>(
        'SELECT flag, big_num, raw FROM typed_vals WHERE id = 1'
      );
      assertResult(
        first.lastInsertRowId === 2 &&
          second.lastInsertRowId === 3 &&
          named.changes === 1 &&
          colonNamed.lastInsertRowId === 4 &&
          atNamed.lastInsertRowId === 5 &&
          indexed.changes === 1 &&
          typed?.flag === 1 &&
          typed.big_num === bigIntVal &&
          typed.raw instanceof Uint8Array &&
          typed.raw.byteLength === 4 &&
          typed.raw[3] === 255,
        '绑定结果或类型往返错误。'
      );
      return '数组/分散/$name/:name/@name/?1 绑定及 boolean/int64/Uint8Array 往返全部通过。';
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
