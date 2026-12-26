import { AppMetrics, Observe } from 'expo-observe';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  '全局属性、首屏/交互打点、自定义日志与捕获异常均可无报错执行，并能从 AppMetrics 主会话回读日志与指标数组。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const eventName = 'observe_qa_' + Date.now();
    try {
      Observe.setGlobalAttributes({ qa_batch: 'batch5', ok: true });
      Observe.markFirstRender();
      Observe.markInteractive({ routeName: '/expo-observe', params: { step: 1 } });
      Observe.logEvent(eventName, {
        body: 'observe demo log',
        severity: 'info',
        attributes: { source: 'case' },
      });
      Observe.reportError(new Error('observe caught demo error'));
      await new Promise((r) => setTimeout(r, 150));

      const session = AppMetrics.getMainSession();
      const logs = await session.getLogs();
      const metrics = await session.getMetrics();
      assertResult(Array.isArray(logs), 'getLogs() 未返回数组');
      assertResult(Array.isArray(metrics), 'getMetrics() 未返回数组');
      const foundLog = logs.some((item) => JSON.stringify(item).includes(eventName));
      return [
        `事件名: ${eventName}`,
        `主会话日志数: ${logs.length}（命中本轮事件: ${foundLog}）`,
        `主会话指标数: ${metrics.length}`,
        '全局属性已清理',
      ].join('\n');
    } finally {
      Observe.setGlobalAttributes(null);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'跨平台运行（iOS、Android、HarmonyOS），不触发远程网络上报。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「记录事件并回读会话」。'}</Text>
        <Text>{'2. 在 Result 中核对主会话日志数、指标数与事件命中情况。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="日志事件、首屏交互打点、全局属性与异常记录">
        <ActionButton
          label="记录事件并回读会话"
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
