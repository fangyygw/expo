import { SQLiteProvider, useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'useSuspense 模式在 Suspense 就绪后通过 useSQLiteContext 读到 99；onError 模式能捕获 onInit 抛出的初始化错误。';

function SuspenseProbe({ onReady }: { onReady: (val: number) => void }) {
  const db = useSQLiteContext();
  const reportedRef = useRef(false);

  useEffect(() => {
    if (reportedRef.current) return;
    reportedRef.current = true;
    const row = db.getFirstSync<{ v: number }>('SELECT v FROM suspense_test');
    onReady(row?.v ?? -1);
  }, [db, onReady]);

  return <Text>{'Suspense 子组件已挂载，正在读取数据库...'}</Text>;
}

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [active, setActive] = useState(false);
  const [runId, setRunId] = useState(0);

  const suspenseResolverRef = useRef<((val: number) => void) | null>(null);
  const errorResolverRef = useRef<((message: string) => void) | null>(null);
  const errorHandledRef = useRef(false);

  const handleSuspenseInit = useCallback(async (db: SQLiteDatabase) => {
    await db.execAsync('CREATE TABLE IF NOT EXISTS suspense_test (v INTEGER); DELETE FROM suspense_test; INSERT INTO suspense_test VALUES (99)');
  }, []);

  const handleErrorInit = useCallback(async () => {
    throw new Error('sqlite-provider-init-failure');
  }, []);

  const handleSuspenseReady = useCallback((val: number) => {
    suspenseResolverRef.current?.(val);
    suspenseResolverRef.current = null;
  }, []);

  const handleProviderError = useCallback((error: Error) => {
    if (errorHandledRef.current) return;
    errorHandledRef.current = true;
    const msg = error.message;
    queueMicrotask(() => {
      errorResolverRef.current?.(msg);
      errorResolverRef.current = null;
    });
  }, []);

  async function verify() {
    errorHandledRef.current = false;
    let suspenseTimer: ReturnType<typeof setTimeout> | undefined;
    let errorTimer: ReturnType<typeof setTimeout> | undefined;
    const suspensePromise = new Promise<number>((resolve, reject) => {
      suspenseResolverRef.current = resolve;
      suspenseTimer = setTimeout(() => reject(new Error('Suspense SQLiteProvider 初始化超时')), 5000);
    });
    const errorPromise = new Promise<string>((resolve, reject) => {
      errorResolverRef.current = resolve;
      errorTimer = setTimeout(() => reject(new Error('onError 回调未在预期时间内触发')), 5000);
    });

    setRunId((n) => n + 1);
    setActive(true);
    try {
      const [suspenseValue, errorMessage] = await Promise.all([suspensePromise, errorPromise]);
      assertResult(suspenseValue === 99, 'Suspense 模式下读回数值不是 99：' + suspenseValue);
      assertResult(
        errorMessage === 'sqlite-provider-init-failure',
        'onError 捕获消息不匹配：' + errorMessage
      );
      return (
        '1. <SQLiteProvider useSuspense> 就绪，useSQLiteContext 回读 v = ' +
        suspenseValue +
        '\n2. <SQLiteProvider onError> 捕获初始化错误：' +
        errorMessage
      );
    } finally {
      if (suspenseTimer !== undefined) clearTimeout(suspenseTimer);
      if (errorTimer !== undefined) clearTimeout(errorTimer);
      suspenseResolverRef.current = null;
      errorResolverRef.current = null;
      setActive(false);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'在示例应用中运行。用例挂载临时内存数据库的 SQLiteProvider，运行结束后卸载。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {'1. 点击「测试 Suspense 与 onError」。\n' +
            '2. 程序并行挂载 <SQLiteProvider useSuspense> 与会触发初始化异常的 <SQLiteProvider onError>。\n' +
            '3. 在「执行结果」查看两个模式的实测回调日志与 PASS 结论。'}
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="测试 Suspense 与 onError">
        <ActionButton
          label="测试 Suspense 与 onError"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        {active ? (
          <>
            <Suspense fallback={<Text>{'Suspense fallback 加载中...'}</Text>}>
              <SQLiteProvider
                key={'suspense-' + runId}
                databaseName=":memory:"
                options={{ useNewConnection: true }}
                useSuspense
                onInit={handleSuspenseInit}
              >
                <SuspenseProbe onReady={handleSuspenseReady} />
              </SQLiteProvider>
            </Suspense>
            <SQLiteProvider
              key={'error-' + runId}
              databaseName=":memory:"
              options={{ useNewConnection: true }}
              onInit={handleErrorInit}
              onError={handleProviderError}
            >
              <Text>{'错误分支不应渲染子组件'}</Text>
            </SQLiteProvider>
          </>
        ) : null}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
