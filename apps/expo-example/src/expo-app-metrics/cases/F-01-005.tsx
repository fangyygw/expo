import { Text } from 'react-native';
import * as API from 'expo-app-metrics';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireNativeMetrics } from '../metricsChecks';

const expected =
  'Session.addMetric 可写入并读回自定义指标；getEndDate 为 null；getForegroundSession / getInactiveSessions / getAllCrashReports 与内存快照契约符合上游。';

type NativeMemorySnapshot = {
  physical: number;
  available: number;
  allocated?: number;
  javaHeap?: number;
};

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    requireNativeMetrics();
    const mainSession = API.default.getMainSession();
    const metricName = 'demoMetric-' + Date.now();
    await mainSession.addMetric({
      category: 'custom',
      name: metricName,
      value: 42,
      timestamp: new Date().toISOString(),
      params: { source: 'demo' },
    });
    const metrics = await mainSession.getMetrics();
    const added = metrics.find((m) => m.name === metricName);
    assertResult(
      added !== undefined &&
        added.category === 'custom' &&
        added.value === 42 &&
        added.sessionId === mainSession.id &&
        added.params?.source === 'demo',
      'Session.addMetric 写入的指标未正确读回。'
    );

    const endDate = await mainSession.getEndDate();
    assertResult(endDate === null, `活动主会话 getEndDate 应为 null，实际为 ${String(endDate)}`);

    const fgSession = await API.default.getForegroundSession();
    if (fgSession !== null) {
      assertResult(
        fgSession.type === 'foreground' && fgSession.id.length > 0 && (await fgSession.isActive()),
        '前台会话字段异常。'
      );
    }

    const inactive = await API.default.getInactiveSessions();
    assertResult(Array.isArray(inactive), 'getInactiveSessions 未返回数组。');

    let crashSummary = 'not-exported';
    if (typeof API.default.getAllCrashReports === 'function') {
      const crashes = await API.default.getAllCrashReports();
      assertResult(Array.isArray(crashes), 'getAllCrashReports 未返回数组。');
      crashSummary = `${crashes.length} 条`;
    }

    const nativeExt = API.default as unknown as {
      takeMemoryUsageSnapshotAsync?: (sessionId?: string) => Promise<NativeMemorySnapshot>;
    };
    let memorySummary = 'not-exported';
    if (typeof nativeExt.takeMemoryUsageSnapshotAsync === 'function') {
      const snapshot = await nativeExt.takeMemoryUsageSnapshotAsync();
      assertResult(
        typeof snapshot === 'object' &&
          snapshot !== null &&
          typeof snapshot.physical === 'number' &&
          snapshot.physical > 0 &&
          typeof snapshot.available === 'number' &&
          snapshot.available >= 0,
        `takeMemoryUsageSnapshotAsync 返回结构异常：${JSON.stringify(snapshot)}`
      );
      memorySummary = `physical=${Math.round(snapshot.physical / 1024 / 1024)}MB, available=${Math.round(snapshot.available / 1024 / 1024)}MB`;
    }

    return [
      `1. addMetric 读回：${metricName}=42 (sessionId match)`,
      `2. mainSession.getEndDate()=null`,
      `3. foregroundSession=${fgSession ? fgSession.id : 'null'}`,
      `4. inactiveSessions=${inactive.length} 条`,
      `5. crashReports=${crashSummary}`,
      `6. memorySnapshot=${memorySummary}`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用配备 ExpoAppMetrics 原生模块的独立 Demo。冷启动重启后可观察到历史 inactiveSessions。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「核对会话扩展与内存快照」。'}</Text>
        <Text>{'2. 查看「执行结果」中的自定义指标、会话状态、历史会话、崩溃报告与内存快照结构。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="核对会话扩展与内存快照">
        <ActionButton
          label="核对会话扩展与内存快照"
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
