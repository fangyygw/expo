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
      const first = db.runSync('INSERT INTO sample VALUES (?, ?)', [2, '参数数组']);
      const second = db.runSync('INSERT INTO sample VALUES (?, ?)', 3, '分开传参');
      const named = db.runSync('UPDATE sample SET label = $text WHERE id = $id', { $text: '命名参数', $id: 1 });
      const colonNamed = db.runSync('INSERT INTO sample VALUES (:id, :label)', { ':id': 4, ':label': '冒号参数' });
      const atNamed = db.runSync('INSERT INTO sample VALUES (@id, @label)', { '@id': 5, '@label': '艾特参数' });
      const indexed = db.runSync('UPDATE sample SET label = ?2 WHERE id = ?1', [5, '索引参数']);
      db.execSync('CREATE TABLE typed_vals (id INTEGER PRIMARY KEY, flag INTEGER, big_num INTEGER, raw BLOB)');
      const blob = new Uint8Array([0, 1, 127, 255]);
      const bigIntVal = 9007199254740991;
      db.runSync('INSERT INTO typed_vals VALUES (?, ?, ?, ?)', [1, true, bigIntVal, blob]);
      const rows = db.getAllSync<{ flag: number; big_num: number; raw: Uint8Array }>(
        'SELECT flag, big_num, raw FROM typed_vals WHERE id = 1'
      );
      const typed = rows[0];
      assertResult(
        first.lastInsertRowId === 2 &&
          second.lastInsertRowId === 3 &&
          named.changes === 1 &&
          colonNamed.lastInsertRowId === 4 &&
          atNamed.lastInsertRowId === 5 &&
          indexed.changes === 1 &&
          rows.length === 1 &&
          typed?.flag === 1 &&
          typed.big_num === bigIntVal &&
          typed.raw instanceof Uint8Array &&
          typed.raw.byteLength === 4 &&
          typed.raw[3] === 255,
        '同步绑定结果或类型往返错误。'
      );
      return '同步数组/分散/$name/:name/@name/?1 绑定及 boolean/int64/Uint8Array/getAllSync 全部通过。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在测试包运行。用例使用独立的内存库或本次创建的临时数据库。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「runSync」。程序创建隔离数据并调用 SQLiteDatabase.runSync。"}</Text>
        <Text>{"2. 在「执行结果」核对回读或拒绝结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"runSync"}>
        <ActionButton
          label={"runSync"}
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
