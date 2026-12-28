import { useState } from 'react';
import { Platform as RNPlatform, StyleSheet, Text, View } from 'react-native';
import { Platform } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const expected =
  'Platform.OS 与 React Native Platform.OS 一致，isDOMAvailable/canUseEventListeners/canUseViewport/isAsyncDebugging 均为布尔值，select 为函数。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [log, setLog] = useState<string[]>([]);

  async function verify() {
    const os = String(Platform.OS);
    const rnOs = String(RNPlatform.OS);
    const isNative = os !== 'web';
    const entries = [
      `1. Platform.OS=${os} (RN=${rnOs})`,
      `2. typeof Platform.select=${typeof Platform.select}`,
      `3. isDOMAvailable=${String(Platform.isDOMAvailable)}`,
      `4. canUseEventListeners=${String(Platform.canUseEventListeners)}`,
      `5. canUseViewport=${String(Platform.canUseViewport)}`,
      `6. isAsyncDebugging=${String(Platform.isAsyncDebugging)}`,
    ];
    setLog(entries);
    assertResult(os === rnOs && os.length > 0, `Platform.OS(${os}) 与 RN(${rnOs}) 不一致`);
    assertResult(typeof Platform.select === 'function', 'Platform.select 不是函数');
    assertResult(
      typeof Platform.isDOMAvailable === 'boolean' &&
        typeof Platform.canUseEventListeners === 'boolean' &&
        typeof Platform.canUseViewport === 'boolean' &&
        typeof Platform.isAsyncDebugging === 'boolean',
      'Platform 环境能力字段存在非布尔值'
    );
    if (isNative) {
      assertResult(
        Platform.isDOMAvailable === false &&
          Platform.canUseEventListeners === false &&
          Platform.canUseViewport === false,
        '原生环境下 DOM/窗口事件/视口能力字段应为 false'
      );
    }
    return entries.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>无需额外权限，读取当前运行时的 Platform 字段。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 点击「核对 Platform 字段」。</Text>
          <Text style={styles.text}>2. 在交互测试日志与 Result 中核对 OS 与环境能力布尔值。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="Platform 平台标识与环境能力">
        <DataRow label="Platform.OS" value={String(Platform.OS)} />
        <DataRow label="isDOMAvailable" value={String(Platform.isDOMAvailable)} />
        <DataRow label="canUseEventListeners" value={String(Platform.canUseEventListeners)} />
        <DataRow label="canUseViewport" value={String(Platform.canUseViewport)} />
        <DataRow label="isAsyncDebugging" value={String(Platform.isAsyncDebugging)} />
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
          label="核对 Platform 字段"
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
