import { CaseConditionError } from '../registry';
import { assertResult as ok } from './publicTypes';
import type { Scenario } from './scenarios';

const sqlite = () => require('expo-sqlite') as typeof import('expo-sqlite');
const precondition = '使用独立内存数据库。无需联网，运行结束时释放语句并关闭数据库。';
const schema = 'CREATE TABLE notes (id INTEGER PRIMARY KEY, label TEXT NOT NULL)';
const insert = 'INSERT INTO notes (label) VALUES (?)';
const select = 'SELECT id, label FROM notes WHERE id >= $min ORDER BY id';
type Row = { id: number; label: string };

function verifyRows(rows: Row[]) {
  ok(
    rows.length === 2 &&
      rows[0]?.id === 1 &&
      rows[0].label === '甲' &&
      rows[1]?.id === 2 &&
      rows[1].label === '乙',
    '结果集中的行数、排序或文字不正确'
  );
}

async function expectError(action: () => unknown, text: string) {
  try {
    await action();
  } catch (error) {
    if (error instanceof Error && error.message.includes(text)) return;
    throw error;
  }
  throw new Error('未拒绝无效操作，预期错误包含 ' + text);
}

async function asyncResults() {
  const db = await sqlite().openDatabaseAsync(':memory:', { useNewConnection: true });
  try {
    await db.execAsync(schema);
    const write = await db.prepareAsync(insert);
    try {
      for (const [index, label] of ['甲', '乙'].entries()) {
        const result = await write.executeAsync([label]);
        ok(result.changes === 1 && result.lastInsertRowId === index + 1, '异步写入元数据错误');
        ok((await result.getFirstAsync()) === null, '无 RETURNING 的写入返回了数据');
        await result.resetAsync();
        ok((await result.getAllAsync()).length === 0, '写入结果重置后非空');
      }
    } finally {
      await write.finalizeAsync();
    }

    const query = await db.prepareAsync(select);
    try {
      ok((await query.getColumnNamesAsync()).join(',') === 'id,label', '异步列名错误');
      const rows = await query.executeAsync<Row>({ $min: 1 });
      const seen: Row[] = [];
      for await (const row of rows) seen.push(row);
      verifyRows(seen);
      await expectError(() => rows.getFirstAsync(), 'resetAsync');
      await rows.resetAsync();
      ok((await rows.getFirstAsync())?.label === '甲', '异步游标没有回到起点');
      await expectError(() => rows.getAllAsync(), 'resetAsync');
      await rows.resetAsync();
      verifyRows(await rows.getAllAsync());

      const second = await query.executeAsync<Row>({ $min: 2 });
      await expectError(() => rows.resetAsync(), 'no longer readable');
      await second.resetAsync();
      const rebound = await second.getAllAsync();
      ok(rebound.length === 1 && rebound[0]?.label === '乙', '重新绑定或首行去重失败');
      const empty = await query.executeAsync<Row>({ $min: 3 });
      ok((await empty.getFirstAsync()) === null, '空查询应返回 null');
      return '异步迭代两行，重置后首行及全部行匹配，旧游标失效，空结果正确';
    } finally {
      await query.finalizeAsync();
    }
  } finally {
    await db.closeAsync();
  }
}

async function syncResults() {
  const db = sqlite().openDatabaseSync(':memory:', { useNewConnection: true });
  try {
    db.execSync(schema);
    const write = db.prepareSync(insert);
    try {
      for (const [index, label] of ['甲', '乙'].entries()) {
        const result = write.executeSync([label]);
        ok(result.changes === 1 && result.lastInsertRowId === index + 1, '同步写入元数据错误');
        ok(result.getAllSync().length === 0, '无 RETURNING 的写入返回了数据');
        result.resetSync();
        ok(result.getFirstSync() === null, '写入结果重置后非空');
      }
    } finally {
      write.finalizeSync();
    }

    const query = db.prepareSync(select);
    try {
      ok(query.getColumnNamesSync().join(',') === 'id,label', '同步列名错误');
      const rows = query.executeSync<Row>({ $min: 1 });
      verifyRows(Array.from(rows));
      await expectError(() => rows.getFirstSync(), 'resetSync');
      rows.resetSync();
      ok(rows.getFirstSync()?.label === '甲', '同步游标没有回到起点');
      await expectError(() => rows.getAllSync(), 'resetSync');
      rows.resetSync();
      verifyRows(rows.getAllSync());
      await expectError(() => rows.getAllSync(), 'resetSync');

      const second = query.executeSync<Row>({ $min: 2 });
      await expectError(() => rows.resetSync(), 'no longer readable');
      second.resetSync();
      const rebound = second.getAllSync();
      ok(rebound.length === 1 && rebound[0]?.id === 2, '重新绑定或首行去重失败');
      const empty = query.executeSync<Row>({ $min: 3 });
      ok(empty.getAllSync().length === 0, '空查询应返回空数组');
      return '同步迭代两行，重复读取被拒绝，重置后数据完整，重新绑定只返回第二行';
    } finally {
      query.finalizeSync();
    }
  } finally {
    db.closeSync();
  }
}

async function transactions() {
  const db = await sqlite().openDatabaseAsync(':memory:', { useNewConnection: true });
  try {
    await db.execAsync(schema);
    db.withTransactionSync(() => {
      ok(db.isInTransactionSync(), '同步事务未开启');
      db.runSync(insert, ['甲']);
    });
    ok(!(await db.isInTransactionAsync()), '同步事务未提交');
    await db.withTransactionAsync(async () => {
      ok(await db.isInTransactionAsync(), '异步事务未开启');
      await db.runAsync(insert, ['乙']);
    });
    ok(!db.isInTransactionSync(), '异步事务未提交');
    await expectError(
      () =>
        db.withTransactionSync(() => {
          db.execSync('DELETE FROM notes');
          throw new Error('intentional-sync-rollback');
        }),
      'intentional-sync-rollback'
    );
    ok(!db.isInTransactionSync(), '同步事务未退出');
    verifyRows(db.getAllSync<Row>(select, { $min: 1 }));
    await expectError(
      () =>
        db.withTransactionAsync(async () => {
          await db.runAsync(insert, ['丙']);
          throw new Error('intentional-async-rollback');
        }),
      'intentional-async-rollback'
    );
    ok(!(await db.isInTransactionAsync()), '异步事务未退出');
    verifyRows(await db.getAllAsync<Row>(select, { $min: 1 }));
    return '两次成功提交，两次异常回滚，保留最初的两行';
  } finally {
    await db.closeAsync();
  }
}

// Metro runs a side-effect entry once. Retain its actual adapter for repeat
// probes, but leave the global namespace unchanged after the synchronous check.
let installed: Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'length' | 'key'> | undefined;
function storageInstall() {
  if ('localStorage' in globalThis) {
    throw new CaseConditionError('已有 localStorage，保留现有存储引擎并跳过安装。');
  }
  const { Storage: kv } = require('expo-sqlite/kv-store') as typeof import('expo-sqlite/kv-store');
  const key = 'expo-example-' + require('expo-modules-core').uuid.v4();
  const firstInstall = !installed;
  if (firstInstall) {
    try {
      require('expo-sqlite/localStorage/install');
      installed = Reflect.get(globalThis, 'localStorage');
      ok(installed && typeof installed.getItem === 'function', '安装后未发现 localStorage');
    } finally {
      ok(Reflect.deleteProperty(globalThis, 'localStorage'), '无法移除本次安装的全局属性');
    }
  }
  const storage = installed;
  ok(storage && storage.getItem(key) === null && kv.getItemSync(key) === null, '临时键不可用');
  const count = storage.length;
  try {
    storage.setItem(key, '示例🙂');
    ok(storage.length === count + 1 && kv.getItemSync(key) === '示例🙂', '未写入 SQLite KV');
    ok(storage.key(storage.length) === null, '越界键应返回 null');
    kv.setItemSync(key, '回读');
    ok(storage.getItem(key) === '回读' && storage.length === count + 1, '双向读取不一致');
  } finally {
    storage.removeItem(key);
  }
  ok(kv.getItemSync(key) === null && storage.length === count, '本次临时键未清理');
  return (
    (firstInstall ? '安装后已移除全局属性' : '复用首次安装的适配器') +
    '，双向读写一致，临时键已删除'
  );
}

export const sqlResultChecks: Scenario[] = [
  {
    api: 'SQLiteStatement.executeAsync · SQLiteExecuteAsyncResult.getFirstAsync / getAllAsync / resetAsync',
    name: '异步游标与参数重绑定',
    precondition,
    steps: '预处理插入两行，逐行迭代后重置。更换参数并尝试重置旧结果，再查询不存在的行。',
    expected: '写入行号为 1 和 2，重置可读回完整两行，旧游标失效，空结果为 null。',
    run: asyncResults,
  },
  {
    api: 'SQLiteStatement.executeSync · SQLiteExecuteSyncResult.getFirstSync / getAllSync / resetSync',
    name: '同步游标与重复读取',
    precondition,
    steps: '同步写入并迭代两行。在读取首行和读取全部行后尝试不重置再读，最后更换参数。',
    expected: '未重置重复读取应抛错，重置后无缺行和重复行，重新绑定后只返回第二行。',
    run: syncResults,
  },
  {
    api: 'withTransactionSync · withTransactionAsync · isInTransactionSync · isInTransactionAsync',
    name: '事务提交与异常回滚',
    precondition,
    steps: '同步与异步各提交一条记录，再主动中断删除和插入事务，检查最终数据。',
    expected: '两次回滚都保留原始数据，数据库退出事务。',
    run: transactions,
  },
  {
    api: 'expo-sqlite/localStorage/install · expo-sqlite/kv-store',
    name: '安装存储适配器并交叉读写',
    precondition: '仅在没有全局 localStorage 时安装。使用随机临时键，保留原有数据。',
    steps:
      '首次加载安装入口后立即移除临时全局属性，使用返回的存储对象与 SQLite KV 双向读写。复测使用同一对象。',
    expected: '两端读到相同文字，更新不增加键数，结束后删除临时键并恢复原始数量。',
    run: storageInstall,
  },
];
