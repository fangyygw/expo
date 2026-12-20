import { getDevToolsPluginClientAsync, unstable_getConnectionInfo } from 'expo/devtools';
import { StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLog, useStepLog, withTimeout } from '../StepLog';

const pluginName = 'expo-example-devtools-probe';
const expected =
  '开发模式且 DevTools 端点可连时：返回已连接的客户端，sendMessage 不抛错，closeAsync 后断开；无端点时显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const steps = useStepLog();

  async function verify() {
    steps.reset();
    if (!__DEV__) {
      throw new CaseConditionError('当前为 Release 包，没有开发服务器 DevTools 端点。');
    }
    const info = unstable_getConnectionInfo();
    steps.log(`连接目标 → ${info.devServer} (${info.useWss ? 'wss' : 'ws'})`);
    let client: Awaited<ReturnType<typeof getDevToolsPluginClientAsync>>;
    try {
      client = await withTimeout(
        getDevToolsPluginClientAsync(pluginName),
        8000,
        '8 秒内未连上 DevTools 端点'
      );
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      steps.log(`getDevToolsPluginClientAsync → 失败：${reason}`);
      throw new CaseConditionError(`无可用 DevTools 端点（${reason}），请连接 Metro 开发服务器后重试。`);
    }
    steps.log(`getDevToolsPluginClientAsync('${pluginName}') → 已返回客户端`);
    assertResult(client.isConnected(), '返回的客户端未连接。');
    assertResult(client.connectionInfo.pluginName === pluginName, 'connectionInfo.pluginName 不一致。');
    steps.log(`isConnected() → true · pluginName=${client.connectionInfo.pluginName}`);
    const subscription = client.addMessageListener('pong', () => {});
    client.sendMessage('ping', { from: 'expo-example', at: Date.now() });
    steps.log('addMessageListener + sendMessage("ping") → 未抛错');
    subscription.remove();
    await client.closeAsync();
    steps.log(`closeAsync() → isConnected=${client.isConnected()}`);
    return `客户端已连接 ${info.devServer} · 发送消息成功 · 已关闭`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'Debug 包并连接 Metro 开发服务器（提供 DevTools WebSocket 端点）；Release 包或无端点时显示条件不满足。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「获取 DevTools 客户端」。'}</Text>
          <Text style={styles.text}>{'2. 核对步骤日志中的连接、发消息与关闭结果，再看 Result。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'getDevToolsPluginClientAsync'}>
        <ActionButton
          label={'获取 DevTools 客户端'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        <StepLog lines={steps.lines} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: palette.text, fontSize: 13, lineHeight: 20 },
});
