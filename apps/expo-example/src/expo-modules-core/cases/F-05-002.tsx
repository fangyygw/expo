import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Platform } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const expected = 'Platform.select 精确命中当前平台键、native 回退及 default 兜底。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [log, setLog] = useState<string[]>([]);

  async function verify() {
    const os = String(Platform.OS);
    const platformNames = {
      harmony: 'harmony',
      ios: 'ios',
      android: 'android',
      web: 'web',
      native: 'native',
      default: 'default',
    };
    const exact = Platform.select(platformNames);
    const nativeBranch = Platform.select({
      native: 'native',
      default: 'default',
    });
    const defaultBranch = Platform.select({
      default: 'fallback',
    });
    const expectedExact =
      os === 'harmony' || os === 'ios' || os === 'android' || os === 'web' ? os : 'native';
    const expectedNative = os === 'web' ? 'default' : 'native';
    const entries = [
      `1. 当前平台：${os}`,
      `2. select({ harmony, ios, android, web, native, default }) -> ${exact} (期望 ${expectedExact})`,
      `3. select({ native, default }) -> ${nativeBranch} (期望 ${expectedNative})`,
      `4. select({ default }) -> ${defaultBranch} (期望 fallback)`,
    ];
    setLog(entries);
    assertResult(
      exact === expectedExact,
      `平台精确匹配失败：期望 ${expectedExact}，实际 ${exact}`
    );
    assertResult(
      nativeBranch === expectedNative,
      `native 分支匹配失败：期望 ${expectedNative}，实际 ${nativeBranch}`
    );
    assertResult(defaultBranch === 'fallback', `default 分支匹配失败：实际 ${defaultBranch}`);
    return entries.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>无需额外权限，使用内置平台映射对象校验分支选择。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 点击「核对 Platform.select」。</Text>
          <Text style={styles.text}>2. 查看精确匹配、native 分支和 default 兜底日志。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="Platform.select 平台分支选择">
        <DataRow label="当前平台" value={String(Platform.OS)} />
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
          label="核对 Platform.select"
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
