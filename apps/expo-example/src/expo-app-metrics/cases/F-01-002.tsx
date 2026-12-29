import { Text } from 'react-native';
import * as API from 'expo-app-metrics';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireNativeMetrics, demoEventName, readDemoLog } from '../metricsChecks';

const expected =
  'logEvent 保留 body / severity / attributes / displayName（expo.log.display_name），并自动丢弃 expo. 保留事件名与保留属性键。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    requireNativeMetrics();
    const name = demoEventName();
    const reservedEvent = 'expo.reserved-demo-event';
    API.default.logEvent(reservedEvent, { body: 'should be dropped' });
    API.default.logEvent(name, {
      displayName: 'Demo Log Display',
      body: 'Demo log body',
      severity: 'warn',
      attributes: {
        expoDemo: 'sample',
        sampleCount: 1,
        'expo.internal': 'should-be-dropped',
      },
    });
    const log = await readDemoLog(name);
    const allLogs = await API.default.getMainSession().getLogs();
    assertResult(
      !allLogs.some((entry) => entry.name === reservedEvent),
      'expo. 保留前缀事件名未被过滤。'
    );
    assertResult(log.attributes?.expoDemo === 'sample', '事件的 expoDemo 属性未正确读回。');
    assertResult(log.attributes?.sampleCount === 1, '事件的数值属性 sampleCount 未正确读回。');
    assertResult(
      log.attributes?.['expo.log.display_name'] === 'Demo Log Display',
      'displayName 未写入 expo.log.display_name。'
    );
    assertResult(
      log.attributes?.['expo.internal'] === undefined,
      '保留属性键 expo.internal 未被过滤。'
    );
    assertResult(log.body === 'Demo log body', '事件的 body 未正确读回：' + String(log.body));
    assertResult(log.severity === 'warn', '事件的 severity 未正确读回：' + String(log.severity));
    return [
      `1. 写入事件：${log.name}`,
      `2. 保留事件名过滤：${reservedEvent} 已丢弃`,
      `3. severity：${log.severity}；body：${log.body}`,
      `4. displayName：${String(log.attributes?.['expo.log.display_name'])}`,
      `5. attributes：${JSON.stringify(log.attributes)}`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用配备 ExpoAppMetrics 原生模块的独立 Demo。请勿在生产应用运行。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「写入一条测试事件」。程序同时测试 expo. 保留事件名、保留属性键过滤以及 displayName 写入。'}</Text>
        <Text>{'2. 在「执行结果」核对同名事件及全部字段已从主会话准确读回。'}</Text>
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
