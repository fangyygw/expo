import { useState } from 'react';
import { NativeModules, StyleSheet, Text, View } from 'react-native';
import { NativeModulesProxy } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const expected =
  'NativeModulesProxy 为可安全读取的非空普通对象（已弃用兼容层；无 NativeUnimoduleProxy 时为空对象 shim）。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [log, setLog] = useState<string[]>([]);

  async function verify() {
    const isObject =
      typeof NativeModulesProxy === 'object' &&
      NativeModulesProxy !== null &&
      !Array.isArray(NativeModulesProxy);
    const keys = isObject ? Object.keys(NativeModulesProxy) : [];
    const hasLegacyProxy = Boolean(NativeModules?.NativeUnimoduleProxy);
    const sample = isObject ? NativeModulesProxy.ExpoApplication : undefined;
    const entries = [
      `1. typeof NativeModulesProxy=${typeof NativeModulesProxy}, isArray=${String(Array.isArray(NativeModulesProxy))}`,
      `2. NativeModules.NativeUnimoduleProxy 已安装=${String(hasLegacyProxy)}`,
      `3. NativeModulesProxy 键数量=${keys.length}`,
      `4. 读取 ExpoApplication -> ${typeof sample}`,
    ];
    setLog(entries);
    assertResult(isObject, 'NativeModulesProxy 不是合法的兼容对象');
    assertResult(
      typeof sample === 'object' || typeof sample === 'undefined',
      `NativeModulesProxy.ExpoApplication 类型异常：${typeof sample}`
    );
    return entries.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            验证已弃用的 NativeModulesProxy 兼容对象（新模块查找请使用 requireNativeModule）。
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 点击「核对 NativeModulesProxy」。</Text>
          <Text style={styles.text}>2. 查看对象类型、旧代理存在性与键数量日志。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="NativeModulesProxy 兼容对象">
        <DataRow
          label="键数量"
          value={
            typeof NativeModulesProxy === 'object' && NativeModulesProxy !== null
              ? String(Object.keys(NativeModulesProxy).length)
              : '异常'
          }
        />
        <DataRow
          label="NativeUnimoduleProxy"
          value={NativeModules?.NativeUnimoduleProxy ? '已安装' : '未安装（shim 模式）'}
        />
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
          label="核对 NativeModulesProxy"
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
