import * as API from 'expo-sqlite';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'FTS5 全文检索命中目标文档；多余命名参数被安全忽略且空文本/0 字节 BLOB 往返一致；会话变更集在数据冲突时按 REPLACE 覆盖；session 与 db 均通过 try/finally 安全关闭。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const logs: string[] = [];
    const db = await API.openDatabaseAsync(':memory:', {
      useNewConnection: true,
      finalizeUnusedStatementsBeforeClosing: false,
    });
    try {
      // 1. FTS5 full-text search
      await db.execAsync(
        "CREATE VIRTUAL TABLE docs USING fts5(title, body); INSERT INTO docs VALUES ('HarmonyOS', 'Expo SQLite FTS5 full text search'); INSERT INTO docs VALUES ('Other', 'Unrelated entry');"
      );
      const hits = await db.getAllAsync<{ title: string }>(
        "SELECT title FROM docs WHERE docs MATCH 'FTS5'"
      );
      assertResult(hits.length === 1 && hits[0]?.title === 'HarmonyOS', 'FTS5 全文检索结果不匹配。');
      logs.push('1. FTS5 MATCH "FTS5" 命中 1 条：title=' + hits[0].title);

      // 2. Extra unmatched named parameters + empty text/blob roundtrip
      await db.execAsync('CREATE TABLE items (id INTEGER PRIMARY KEY, label TEXT, raw BLOB)');
      await db.runAsync('INSERT INTO items VALUES ($id, $label, $raw)', {
        $id: 1,
        $label: '',
        $raw: new Uint8Array(0),
        $unusedExtra: 'should-be-ignored',
      });
      const item = await db.getFirstAsync<{ id: number; label: string; raw: Uint8Array }>(
        'SELECT id, label, raw FROM items WHERE id = $id',
        { $id: 1, $extraFilter: 999 }
      );
      assertResult(
        item?.id === 1 && item.label === '' && item.raw instanceof Uint8Array && item.raw.byteLength === 0,
        '空字符串/空 BLOB 或多余命名参数回读失败。'
      );
      logs.push('2. 多余命名参数安全忽略，空文本与 0 字节 BLOB 往返一致');

      // 3. Session conflict replacement (SQLITE_CHANGESET_REPLACE)
      const session = await db.createSessionAsync('main');
      try {
        await session.attachAsync('items');
        await db.runAsync('UPDATE items SET label = ? WHERE id = 1', 'from-session');
        const diff = await session.createChangesetAsync();
        assertResult(diff.byteLength > 0, '会话变更集为空。');
        await session.enableAsync(false);
        // Create a DATA conflict on the same row before applying changeset
        await db.runAsync('UPDATE items SET label = ? WHERE id = 1', 'conflicting-local');
        await session.applyChangesetAsync(diff);
        const afterConflict = await db.getFirstAsync<{ label: string }>(
          'SELECT label FROM items WHERE id = 1'
        );
        assertResult(
          afterConflict?.label === 'from-session',
          '会话冲突覆盖失败，当前值：' + String(afterConflict?.label)
        );
        logs.push('3. 会话冲突应用成功覆盖为：' + afterConflict.label);
      } finally {
        await session.closeAsync();
      }
      // 4. Detailed UNIQUE constraint error message
      let constraintMsg = '';
      try {
        await db.runAsync('INSERT INTO items VALUES (1, ?, ?)', 'dup', new Uint8Array(0));
      } catch (err) {
        constraintMsg = err instanceof Error ? err.message : String(err);
      }
      assertResult(
        /UNIQUE constraint failed/i.test(constraintMsg),
        '未返回详细的 UNIQUE constraint failed 错误：' + constraintMsg
      );
      logs.push('4. 详细错误消息保留成功：' + constraintMsg);
    } finally {
      await db.closeAsync();
    }

    // 5. Chinese + space database filename roundtrip
    const cjkName = `测试 db-${Date.now()}.db`;
    const cjkDb = await API.openDatabaseAsync(cjkName, { useNewConnection: true });
    try {
      await cjkDb.execAsync("CREATE TABLE t (v TEXT); INSERT INTO t VALUES ('ok')");
      const row = await cjkDb.getFirstAsync<{ v: string }>('SELECT v FROM t');
      assertResult(row?.v === 'ok', '中文与空格数据库名读写失败。');
      logs.push('5. 中文+空格库名读写与清理通过：' + cjkName);
    } finally {
      await cjkDb.closeAsync();
      await API.deleteDatabaseAsync(cjkName);
    }

    return logs.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'在示例应用中运行。用例在独立临时内存库中执行，无需联网。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {'1. 点击「核验 FTS5、命名参数与会话冲突」。\n' +
            '2. 程序依次验证 FTS5 虚拟表检索、多余命名参数与空值/空 BLOB 往返、会话变更集冲突覆盖以及 session 与 db 在 try/finally 中的安全关闭。\n' +
            '3. 在「执行结果」核对 4 步日志与 PASS 结论。'}
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="核验 FTS5、命名参数与会话冲突">
        <ActionButton
          label="核验 FTS5、命名参数与会话冲突"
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
