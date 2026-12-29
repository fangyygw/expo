import AppMetrics, { AppMetricsErrorBoundary } from 'expo-app-metrics';
import { useState } from 'react';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const message = 'Expo Demo render error';
const expected =
  '回退界面显示样例错误，原生在主会话 logs 中记录 js.exception 日志（含 errorBoundary 与 component_stack）；点击恢复后子组件恢复渲染。';

function Sample({ fail, report }: { fail: boolean; report: () => void }) {
  if (fail) throw new Error(message);
  return <Text onLayout={report}>样例子组件已显示</Text>;
}

async function findExceptionLog() {
  for (let attempt = 0; attempt < 20; attempt++) {
    const logs = await AppMetrics.getMainSession().getLogs();
    const matched = logs.find(
      (entry) =>
        entry.name === 'js.exception' &&
        entry.severity === 'error' &&
        entry.attributes?.['exception.message'] === message &&
        entry.attributes?.['expo.error.source'] === 'errorBoundary' &&
        entry.attributes?.['expo.error.is_fatal'] === false
    );
    if (matched) {
      return matched;
    }
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  return undefined;
}

export default function ErrorBoundaryCase() {
  const [failed, setFailed] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const { state, run } = useCaseResult();

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>在独立 Demo 中运行。用例会在主会话记录一条预期的合成 js.exception 日志。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>1. 点击「触发样例错误」，确认回退界面显示 Expo Demo render error。</Text>
        <Text>2. 点击「恢复样例」，查看子组件恢复显示与「执行结果」中的 js.exception 校验结果。</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="错误边界">
        <ActionButton label="触发样例错误" disabled={failed} onPress={() => setFailed(true)} />
        <AppMetricsErrorBoundary
          fallback={({ error, resetError }) => (
            <>
              <Text>{error instanceof Error ? error.message : '未知错误'}</Text>
              <ActionButton
                label="恢复样例"
                onPress={() => {
                  if (!(error instanceof Error) || error.message !== message) {
                    void run(() => {
                      throw new Error('回退内容不符。');
                    });
                    return;
                  }
                  setRestoring(true);
                  setFailed(false);
                  resetError();
                }}
              />
            </>
          )}
        >
          <Sample
            fail={failed}
            report={() => {
              if (restoring) {
                setRestoring(false);
                void run(async () => {
                  const record = await findExceptionLog();
                  assertResult(
                    record !== undefined,
                    '未在主会话 logs 中找到对应的 js.exception 记录。'
                  );
                  const componentStack = record.attributes?.['expo.error.component_stack'];
                  assertResult(
                    typeof componentStack === 'string' && componentStack.length > 0,
                    'js.exception 缺少 expo.error.component_stack。'
                  );
                  return [
                    `1. 捕获渲染错误：${message}`,
                    `2. js.exception 日志已写入主会话（severity=${record.severity}，source=errorBoundary，is_fatal=false）`,
                    `3. component_stack 长度=${componentStack.length}`,
                    '4. 点击恢复后子组件重新渲染成功',
                  ].join('\n');
                });
              }
            }}
          />
        </AppMetricsErrorBoundary>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
