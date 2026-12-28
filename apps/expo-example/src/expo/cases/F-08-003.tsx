import { useDevToolsPluginClient } from 'expo/devtools';
import { Component, useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLog, useStepLog } from '../StepLog';
import { waitForDemoSignal } from '../waitForDemoSignal';

const pluginName = 'expo-example-devtools-hook';
const expected =
  '开发模式且 DevTools 端点可连时：Hook 先返回 null，随后返回已连接客户端；卸载后释放；无端点时显示条件不满足。';

type Probe = { initialNull: boolean | null; connected: boolean; error: string | null };

class HookBoundary extends Component<{ onError: (message: string) => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    this.props.onError(error instanceof Error ? error.message : String(error));
  }
  render() {
    return this.state.failed ? <Text style={styles.text}>{'Hook 抛出错误'}</Text> : this.props.children;
  }
}

function HookConsumer({ probe }: { probe: { current: Probe } }) {
  const client = useDevToolsPluginClient(pluginName);
  if (probe.current.initialNull === null) {
    probe.current.initialNull = client === null;
  }
  useEffect(() => {
    if (client != null) {
      probe.current.connected = client.isConnected();
    }
  }, [client, probe]);
  return <Text style={styles.text}>{client == null ? 'Hook 返回 null（连接中）' : `已连接：${client.connectionInfo.devServer}`}</Text>;
}

export default function TestCase() {
  const { state, run } = useCaseResult();
  const steps = useStepLog();
  const [mounted, setMounted] = useState(false);
  const probe = useRef<Probe>({ initialNull: null, connected: false, error: null });

  async function verify() {
    steps.reset();
    if (!__DEV__) {
      throw new CaseConditionError('当前为 Release 包，没有开发服务器 DevTools 端点。');
    }
    setMounted(false);
    probe.current = { initialNull: null, connected: false, error: null };
    await new Promise((resolve) => setTimeout(resolve, 50));
    setMounted(true);
    steps.log(`挂载 useDevToolsPluginClient('${pluginName}')`);
    try {
      await waitForDemoSignal(() => probe.current.initialNull !== null, 'Hook 未渲染。');
      steps.log(`首次渲染返回 → ${probe.current.initialNull ? 'null' : '客户端'}`);
      const deadline = Date.now() + 8000;
      while (!probe.current.connected && probe.current.error == null && Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      if (probe.current.error != null) {
        steps.log(`Hook 抛错 → ${probe.current.error}`);
        throw new CaseConditionError(`无可用 DevTools 端点（${probe.current.error}）。`);
      }
      if (!probe.current.connected) {
        steps.log('8 秒内未取得已连接客户端');
        throw new CaseConditionError('8 秒内未连上 DevTools 端点，请连接 Metro 开发服务器后重试。');
      }
      steps.log('Hook 返回客户端 → isConnected=true');
      assertResult(probe.current.initialNull === true, '首次渲染应返回 null。');
      return '首次 null → 已连接客户端';
    } finally {
      setMounted(false);
      steps.log('卸载 Hook 组件（触发 closeAsync）');
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'Debug 包并连接 Metro 开发服务器；Release 包或无 DevTools 端点时显示条件不满足。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「挂载 DevTools Hook」。'}</Text>
          <Text style={styles.text}>{'2. 观察预览区 Hook 状态，核对步骤日志，再看 Result。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'useDevToolsPluginClient'}>
        <View style={styles.preview}>
          {mounted ? (
            <HookBoundary
              onError={(message) => {
                probe.current.error = message;
              }}>
              <HookConsumer probe={probe} />
            </HookBoundary>
          ) : (
            <Text style={styles.text}>{'Hook 组件未挂载'}</Text>
          )}
        </View>
        <ActionButton
          label={'挂载 DevTools Hook'}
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
  preview: { paddingVertical: 6 },
});
