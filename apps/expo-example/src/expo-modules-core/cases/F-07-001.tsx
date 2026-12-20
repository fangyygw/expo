import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { NativeModule } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const expected =
  'NativeModule 与 globalThis.expo.NativeModule 一致，子类完整支持 addListener/emit/listenerCount/removeListener/removeAllListeners 与 startObserving/stopObserving。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [log, setLog] = useState<string[]>([]);

  async function verify() {
    const started: string[] = [];
    const stopped: string[] = [];
    const received: string[] = [];

    class DemoNativeModule extends NativeModule<{ ping: (value: string) => void; pong: () => void }> {
      override startObserving(event: 'ping' | 'pong') {
        started.push(event);
      }
      override stopObserving(event: 'ping' | 'pong') {
        stopped.push(event);
      }
    }

    const mod = new DemoNativeModule();
    const onPing = (value: string) => received.push(value);
    const subA = mod.addListener('ping', onPing);
    const subB = mod.addListener('ping', (value) => received.push(`${value}!`));
    const countWithTwo = mod.listenerCount('ping');
    mod.emit('ping', 'ok');
    mod.removeListener('ping', onPing);
    const countAfterRemoveOne = mod.listenerCount('ping');
    mod.addListener('pong', () => {});
    mod.removeAllListeners('ping');
    const countPingAfterAll = mod.listenerCount('ping');
    const countPongAfterAll = mod.listenerCount('pong');
    mod.removeAllListeners('pong');
    subA.remove();
    subB.remove();

    const entries = [
      `1. NativeModule === globalThis.expo.NativeModule: ${String(NativeModule === globalThis.expo.NativeModule)}`,
      `2. listenerCount 变化: 2 -> ${countAfterRemoveOne} -> ${countPingAfterAll} (pong=${countPongAfterAll})`,
      `3. emit('ping', 'ok') -> [${received.join(', ')}]`,
      `4. startObserving -> [${started.join(', ')}], stopObserving -> [${stopped.join(', ')}]`,
    ];
    setLog(entries);
    assertResult(NativeModule === globalThis.expo.NativeModule, 'NativeModule 导出与全局引用不一致');
    assertResult(
      countWithTwo === 2 &&
        countAfterRemoveOne === 1 &&
        countPingAfterAll === 0 &&
        countPongAfterAll === 1 &&
        mod.listenerCount('pong') === 0,
      'NativeModule 监听器计数异常'
    );
    assertResult(received.join(',') === 'ok,ok!', 'NativeModule 事件投递结果异常');
    assertResult(
      started.join(',') === 'ping,pong' && stopped.join(',') === 'ping,pong',
      'NativeModule 观察生命周期回调异常'
    );
    return entries.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>直接使用导出的 NativeModule 基类创建测试子类，无需系统权限。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 点击「验证 NativeModule 事件与观察」。</Text>
          <Text style={styles.text}>2. 查看步骤日志中的监听计数、事件值及 start/stopObserving。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="NativeModule 基类事件与生命周期">
        <DataRow label="已执行步骤" value={log.length > 0 ? `${log.length} 步` : '未执行'} />
        {log.length > 0 ? (
          <View style={styles.logBox}>
            {log.map((line, index) => (
              <Text key={`${index}-${line}`} selectable style={styles.logText}>
                {line}
              </Text>
            ))}
          </View>
        ) : null}
        <ActionButton
          label="验证 NativeModule 事件与观察"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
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
  logBox: {
    backgroundColor: palette.surfaceRaised,
    borderColor: palette.line,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 4,
    padding: 10,
  },
  logText: { color: palette.text, fontFamily: 'monospace', fontSize: 11, lineHeight: 16 },
});
