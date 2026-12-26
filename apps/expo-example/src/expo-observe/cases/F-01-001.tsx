import ObserveDefault, { Observe } from 'expo-observe';
import { requireNativeModule } from 'expo-modules-core';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'Observe 默认导出与具名导出引用一致，configure() 触发事件回调，getIntegrations() 返回对象且全量替换生效。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    assertResult(Observe === ObserveDefault, 'default 与具名 Observe 导出不一致');
    assertResult(
      typeof Observe.registerIntegration === 'function',
      '缺少 Observe.registerIntegration'
    );
    const received: Record<string, unknown>[] = [];
    // Subscribe on the unwrapped native module to avoid upstream Proxy receiver errors in Hermes JSI.
    const nativeObserve = requireNativeModule<{
      addListener(
        eventName: 'configure',
        listener: (payload: Record<string, unknown>) => void
      ): { remove(): void };
    }>('ExpoObserve');
    const subscription = nativeObserve.addListener('configure', (payload) => {
      received.push(payload);
    });
    try {
      Observe.configure({
        environment: 'staging',
        dispatchingEnabled: false,
        dispatchInDebug: false,
        sampleRate: 0.5,
        integrations: {},
      });
      await new Promise((r) => setTimeout(r, 150));
      assertResult(received.length >= 1, '未收到 native configure 事件');
      const last = received[received.length - 1];
      assertResult(
        Boolean(last) && typeof last?.integrations === 'object' && last.integrations !== null,
        'configure 事件 payload 缺少 integrations 对象'
      );
      const integrations = Observe.getIntegrations();
      assertResult(
        Boolean(integrations) && typeof integrations === 'object',
        'getIntegrations() 未返回对象'
      );
      return [
        'Observe === default: true',
        `configure 事件回调次数: ${received.length}`,
        `getIntegrations() 键数: ${Object.keys(integrations).length}`,
        'registerIntegration 类型: function',
      ].join('\n');
    } finally {
      Observe.configure({ integrations: {} });
      subscription.remove();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'跨平台运行（iOS、Android、HarmonyOS），本用例仅传入空 integrations 避免改动全局路由集成状态。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「验证配置同步与事件」。'}</Text>
        <Text>{'2. 在 Result 中核对导出一致性、configure 事件计数与集成配置查询结果。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="配置同步、集成查询与 configure 事件">
        <ActionButton
          label="验证配置同步与事件"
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
