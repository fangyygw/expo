import * as API from 'expo-sqlite';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { temporaryName } from '../sqliteFixtures';

const SAMPLE_DB_ASSET = require('../../../assets/sqlite/sample.db');

const expected =
  'SQLiteProvider 通过 assetSource 导入 sample.db 至自定义目录 directory 后，useSQLiteContext 可读到 2 条预置数据 (1, "alpha")、(2, "beta")，成功创建并回读 TEMP 表，且内置数学函数 SELECT sqrt(16) 返回 4；运行结束后卸载并清理临时库文件。';

function AssetProbe({
  onDone,
  onFail,
}: {
  onDone: (summary: string) => void;
  onFail: (error: Error) => void;
}) {
  const db = useSQLiteContext();
  const ranRef = useRef(false);

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;
    void (async () => {
      try {
        const logs: string[] = [];
        const rows = await db.getAllAsync<{ id: number; name: string }>(
          'SELECT id, name FROM seed ORDER BY id'
        );
        assertResult(
          rows.length === 2 &&
            rows[0]?.id === 1 &&
            rows[0].name === 'alpha' &&
            rows[1]?.id === 2 &&
            rows[1].name === 'beta',
          '预置数据库 seed 行不匹配：' + JSON.stringify(rows)
        );
        logs.push('1. seed 表回读 2 行：' + JSON.stringify(rows));

        await db.execAsync(
          "CREATE TEMP TABLE temp_probe (id INTEGER PRIMARY KEY, val TEXT); INSERT INTO temp_probe VALUES (1, 'mem-temp');"
        );
        const tempRow = await db.getFirstAsync<{ id: number; val: string }>(
          'SELECT id, val FROM temp_probe WHERE id = 1'
        );
        assertResult(
          tempRow?.id === 1 && tempRow.val === 'mem-temp',
          'TEMP 表读写失败：' + JSON.stringify(tempRow)
        );
        logs.push('2. TEMP 表读写成功：' + JSON.stringify(tempRow));

        const mathRow = await db.getFirstAsync<{ root: number }>('SELECT sqrt(16) AS root');
        assertResult(
          mathRow?.root === 4,
          'SQLite 内置数学函数 sqrt(16) 返回异常：' + JSON.stringify(mathRow)
        );
        logs.push('3. SELECT sqrt(16) AS root = ' + String(mathRow.root));
        logs.push('4. databasePath = ' + db.databasePath);
        onDone(logs.join('\n'));
      } catch (error) {
        onFail(error instanceof Error ? error : new Error(String(error)));
      }
    })();
  }, [db, onDone, onFail]);

  return <Text>{'正在校验预置数据库、TEMP 表与数学函数...'}</Text>;
}

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [session, setSession] = useState<{ dbName: string; customDir: string } | null>(null);
  const resolveRef = useRef<((summary: string) => void) | null>(null);
  const rejectRef = useRef<((error: Error) => void) | null>(null);

  const handleDone = useCallback((summary: string) => {
    resolveRef.current?.(summary);
    resolveRef.current = null;
    rejectRef.current = null;
  }, []);

  const handleFail = useCallback((error: Error) => {
    rejectRef.current?.(error);
    resolveRef.current = null;
    rejectRef.current = null;
  }, []);

  async function verify() {
    const baseDir = API.defaultDatabaseDirectory.replace(/\/+$/, '');
    const customDir = baseDir + '/expo-sqlite-asset-dir';
    const dbName = temporaryName();

    let timeoutTimer: ReturnType<typeof setTimeout> | undefined;
    const probePromise = new Promise<string>((resolve, reject) => {
      resolveRef.current = resolve;
      rejectRef.current = reject;
      timeoutTimer = setTimeout(() => reject(new Error('assetSource SQLiteProvider 初始化超时')), 8000);
    });

    setSession({ dbName, customDir });
    let summary = '';
    let hasPrimaryError = false;
    try {
      summary = await probePromise;
    } catch (error) {
      hasPrimaryError = true;
      throw error;
    } finally {
      if (timeoutTimer !== undefined) clearTimeout(timeoutTimer);
      resolveRef.current = null;
      rejectRef.current = null;
      setSession(null);
      // Wait briefly for SQLiteProvider teardown closeAsync() before deleting the file.
      let deleted = false;
      for (let attempt = 0; attempt < 15 && !deleted; attempt++) {
        await new Promise((resolve) => setTimeout(resolve, 50));
        try {
          await API.deleteDatabaseAsync(dbName, customDir);
          deleted = true;
        } catch {
          // retry until provider teardown completes
        }
      }
      if (!deleted) {
        if (!hasPrimaryError) {
          throw new Error('临时库清理重试超时（' + dbName + '）');
        }
      } else {
        summary += '\n5. 卸载后已删除临时库：' + dbName;
      }
    }

    return summary;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'在示例应用中运行（iOS / Android / HarmonyOS 三端通用）。应用内置 assets/sqlite/sample.db 预置数据库文件。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {'1. 点击「导入预置库并校验 SQLite 特性」。\n' +
            '2. 程序挂载 <SQLiteProvider assetSource={{ assetId: sample.db, forceOverwrite: true }} directory={customDir}>。\n' +
            '3. 子组件通过 useSQLiteContext 读取 seed 预置行，执行 CREATE TEMP TABLE 与 SELECT sqrt(16) AS root，结束后卸载 Provider 并清理临时库。\n' +
            '4. 在「执行结果」核对 5 步日志与 PASS 结论。'}
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="导入预置库并校验 SQLite 特性">
        <ActionButton
          label="导入预置库并校验 SQLite 特性"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        {session ? (
          <SQLiteProvider
            key={session.dbName}
            databaseName={session.dbName}
            directory={session.customDir}
            options={{ useNewConnection: true }}
            assetSource={{ assetId: SAMPLE_DB_ASSET, forceOverwrite: true }}
            onError={handleFail}
          >
            <AssetProbe onDone={handleDone} onFail={handleFail} />
          </SQLiteProvider>
        ) : null}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
