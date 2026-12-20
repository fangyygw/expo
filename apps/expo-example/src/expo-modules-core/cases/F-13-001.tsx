import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { requireNativeModule } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const expected = '已注册模块可取得，缺失模块调用抛出异常。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [log, setLog] = useState<string[]>([]);

  async function verify() {
    const entries: string[] = [];
    const module = requireNativeModule<object>('ExpoApplication');
    entries.push(`1. requireNativeModule('ExpoApplication') -> ${typeof module}`);
    let rejected = false;
    let errorMessage = '';
    try {
      requireNativeModule('ExpoExampleMissingRuntimeAudit');
    } catch (error) {
      rejected = true;
      errorMessage = error instanceof Error ? error.message : String(error);
    }
    entries.push(
      `2. requireNativeModule('ExpoExampleMissingRuntimeAudit') -> ${rejected ? `已抛出：${errorMessage}` : '未抛出'}`
    );
    setLog(entries);
    assertResult(
      typeof module === 'object' && module !== null && rejected,
      '已注册模块或不存在模块的行为异常'
    );
    return entries.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>宿主已注册 ExpoApplication 模块，无需额外权限。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 点击「取得已注册原生模块」。</Text>
          <Text style={styles.text}>2. 查看交互测试步骤日志及 Result 中的判定。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="取得已注册原生模块">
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
          label="取得已注册原生模块"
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
