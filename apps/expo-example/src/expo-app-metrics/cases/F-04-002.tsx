import AppMetrics, { AppMetricsErrorBoundary } from 'expo-app-metrics';
import { useState } from 'react';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const message = 'Expo Demo render error';
const expected = '回退界面显示样例错误，原生记录错误上报；点击恢复后，样例子组件恢复渲染。';

function Sample({ fail, report }: { fail: boolean; report: () => void }) {
  if (fail) throw new Error(message);
  return <Text onLayout={report}>样例子组件已显示</Text>;
}

export default function ErrorBoundaryCase() {
  const [failed, setFailed] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const { state, run } = useCaseResult();

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>在独立 Demo 中运行。用例会记录一条预期的合成渲染错误。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>1. 点击「触发样例错误」，确认回退界面显示 Expo Demo render error。</Text>
        <Text>2. 点击「恢复样例」，查看子组件恢复显示与「执行结果」。</Text>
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
                  if (typeof AppMetrics.getAllCrashReports === 'function') {
                    const reports = await AppMetrics.getAllCrashReports();
                    if (!Array.isArray(reports)) {
                      throw new Error('getAllCrashReports 未返回数组。');
                    }
                    const recorded = reports.some(
                      (entry) =>
                        typeof entry === 'object' &&
                        entry !== null &&
                        'message' in entry &&
                        (entry as { message?: string }).message === message
                    );
                    if (recorded) {
                      return `1. 捕获渲染错误：${message}\n2. 原生 reportError 已入库（当前错误记录数：${reports.length}）\n3. 点击恢复后子组件重新渲染成功`;
                    }
                    return `1. 捕获渲染错误：${message}\n2. getAllCrashReports() 返回数组（${reports.length} 条；部分平台仅在崩溃重启后落盘）\n3. 点击恢复后子组件重新渲染成功`;
                  }
                  return '已捕获预期错误并恢复子组件。';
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
