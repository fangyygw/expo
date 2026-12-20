import { Platform, Text } from 'react-native';
import * as API from 'expo-app-metrics';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { demoEventName, readDemoLog } from '../metricsChecks';

const expected = "写入后可找到测试日志，清理后日志数组为空。任何非测试记录都会阻止执行。";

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
    const [logs, metrics, crashes] = await Promise.all([session.getLogs(), session.getMetrics(), API.default.getAllCrashReports?.()]);
    const unexpectedMetrics = metrics.filter((metric) => metric.category !== 'appStartup');
    if (!crashes || unexpectedMetrics.length || crashes.length || logs.some((log) => !log.name.startsWith('expo-demo-metrics-'))) {
      throw new CaseConditionError('当前 Demo 含其他指标、日志或崩溃记录，请在新的独立测试进程运行。');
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
        <Text>{"使用配备 ExpoAppMetrics 原生模块的独立 Demo。请勿在生产应用运行。先重新启动 Demo，避免同会话里混有其他指标或崩溃数据。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「清理独立 Demo 测试日志」。程序先检查没有非本用例日志、指标或崩溃记录，再写一条测试日志并执行清理。"}</Text>
        <Text>{"2. 查看「执行结果」中的清理前后记录数。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"清理独立 Demo 测试日志"}>
        <ActionButton
          label={"清理独立 Demo 测试日志"}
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
