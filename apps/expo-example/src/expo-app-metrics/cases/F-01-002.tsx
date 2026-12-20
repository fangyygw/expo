import { Text } from 'react-native';
import * as API from 'expo-app-metrics';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireNativeMetrics, demoEventName, readDemoLog } from '../metricsChecks';

const expected = '从主会话读回本轮合成事件，时间有效，body / severity / attributes 均与输入一致。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    requireNativeMetrics();
    const name = demoEventName();
    API.default.logEvent(name, {
      body: 'Demo log body',
      severity: 'warn',
      attributes: { expoDemo: 'sample', sampleCount: 1 },
    });
    const log = await readDemoLog(name);
    assertResult(log.attributes?.expoDemo === 'sample', '事件的 expoDemo 属性未正确读回。');
    assertResult(log.attributes?.sampleCount === 1, '事件的数值属性 sampleCount 未正确读回。');
    assertResult(log.body === 'Demo log body', '事件的 body 未正确读回：' + String(log.body));
    assertResult(log.severity === 'warn', '事件的 severity 未正确读回：' + String(log.severity));
    return [
      `1. 写入事件：${log.name}`,
      `2. 时间戳：${log.timestamp}`,
      `3. severity：${log.severity}；body：${log.body}`,
      `4. attributes：${JSON.stringify(log.attributes)}`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用配备 ExpoAppMetrics 原生模块的独立 Demo。请勿在生产应用运行。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「写入一条测试事件」。程序使用唯一名称写入带 body、severity 与 attributes 的合成日志。'}</Text>
        <Text>{'2. 在「执行结果」核对同名事件及其完整字段已从主会话准确读回。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="写入一条测试事件">
        <ActionButton
          label="写入一条测试事件"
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
