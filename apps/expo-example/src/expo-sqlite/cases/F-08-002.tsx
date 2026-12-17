import { SQLiteProvider, useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useCallback, useRef, type RefObject } from 'react';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = 'useSQLiteContext 拿到的是 Provider 初始化的连接，能读到 ID 42。';
function QueryCase({ initialized }: { initialized: RefObject<SQLiteDatabase | undefined> }) {
  const db = useSQLiteContext();
  const { state, run } = useCaseResult();

  async function verify() {
    const value = await db.getFirstAsync<{ id: number }>('SELECT id FROM test');
    assertResult(db === initialized.current && value?.id === 42, '连接引用或样例记录不匹配。');
    return 'Provider 初始化连接一致，id：' + value.id;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>打开本页，等待内存数据库初始化。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>1. 点击「读取上下文数据库」。</Text>
        <Text>2. 检查「执行结果」的连接一致性及记录 ID。</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="读取上下文数据库">
        <ActionButton label="读取上下文数据库" disabled={state.phase === 'running'} onPress={() => void run(verify)} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}

export default function TestCase() {
  const initialized = useRef<SQLiteDatabase | undefined>(undefined);
  const onInit = useCallback(async (db: SQLiteDatabase) => {
    await db.execAsync('CREATE TABLE test (id INTEGER); INSERT INTO test VALUES (42)');
    initialized.current = db;
  }, []);
  return (
    <SQLiteProvider databaseName=":memory:" options={{ useNewConnection: true }} onInit={onInit}>
      <QueryCase initialized={initialized} />
    </SQLiteProvider>
  );
}
