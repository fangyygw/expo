import { Platform, Text } from 'react-native';
import * as API from 'expo-app-metrics';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { demoEventName, readDemoLog } from '../metricsChecks';

const expected =
  '写入后可找到测试日志，清理后日志数组为空。允许清理本模块其他用例产生的合成记录，非 Demo 记录或原生崩溃仍会阻止执行。';

function isDemoMetric(metric: { category: string; name: string }): boolean {
  return (
    metric.category === 'appStartup' ||
    (metric.category === 'custom' && metric.name.startsWith('demoMetric-'))
  );
}

function isDemoLog(log: { name: string; attributes?: Record<string, unknown> | null }): boolean {
  return (
    log.name.startsWith('expo-demo-metrics-') ||
    (log.name === 'js.exception' &&
      log.attributes?.['expo.error.source'] === 'errorBoundary' &&
      log.attributes?.['exception.message'] === 'Expo Demo render error')
  );
}

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS === 'ios') {
      await API.default.clearStoredEntries();
      throw new CaseConditionError(
        'iOS 原生 clearStoredEntries 当前为上游空操作（no-op），不支持清空本地会话日志。'
      );
    }
    const session = API.default.getMainSession();
    const [logs, metrics, crashes] = await Promise.all([
      session.getLogs(),
      session.getMetrics(),
      API.default.getAllCrashReports?.(),
    ]);
    if (!crashes) {
      throw new CaseConditionError('当前平台未提供 getAllCrashReports，无法确认原生崩溃状态。');
    }
    const unexpectedMetrics = metrics.filter((metric) => !isDemoMetric(metric));
    const unexpectedLogs = logs.filter((log) => !isDemoLog(log));
    const reasons: string[] = [];
    if (unexpectedMetrics.length > 0) {
      reasons.push(
        `非测试指标(${unexpectedMetrics.map((m) => `${m.category}/${m.name}`).join(', ')})`
      );
    }
    if (unexpectedLogs.length > 0) {
      reasons.push(`非测试日志(${unexpectedLogs.map((l) => l.name).join(', ')})`);
    }
    if (crashes.length > 0) {
      reasons.push(`存在原生崩溃报告(${crashes.length} 条)`);
    }
    if (reasons.length > 0) {
      throw new CaseConditionError(`当前 Demo 含其他数据，已阻止清理：${reasons.join('；')}。`);
    }
    const name = demoEventName();
    API.default.logEvent(name);
    await readDemoLog(name);
    const before = (await session.getLogs()).length;
    await API.default.clearStoredEntries();
    const after = (await session.getLogs()).length;
    assertResult(before > 0 && after === 0, '清理前后日志数未达到预期。');
    return '清理前：' + before + '；清理后：' + after;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>
          {
            '使用配备 ExpoAppMetrics 原生模块的独立 Demo。请勿在生产应用运行。可按任意顺序运行本模块其他用例后再执行；若存在非 Demo 记录或原生崩溃报告则会阻止清理并提示具体项。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {
            '1. 点击「清理独立 Demo 测试日志」。程序先确认不存在非本模块 Demo 的指标、日志或原生崩溃报告，再写一条测试日志并执行清理。'
          }
        </Text>
        <Text>{'2. 查看「执行结果」中的清理前后记录数。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="清理独立 Demo 测试日志">
        <ActionButton
          label="清理独立 Demo 测试日志"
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
