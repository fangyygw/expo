import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { NativeModule, registerWebModule } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

class DemoWebModule extends NativeModule {
  readLabel() {
    return 'Expo Web';
  }
}

const expected = '仅 @platform web 生效：两次注册返回同一单例，公开方法返回 Expo Web。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [log, setLog] = useState<string[]>([]);

  async function verify() {
    const os = String(Platform.OS);
    if (os !== 'web') {
      const entry = `当前平台为 ${os}，registerWebModule 为 @platform web 接口，跳过注册校验。`;
      setLog([entry]);
      throw new CaseConditionError(
        `registerWebModule 仅用于 @platform web（当前平台：${os}），请在 Web 端执行该用例。`
      );
    }
    const first = registerWebModule(DemoWebModule, 'ExpoExampleRuntimeWebAudit');
    const second = registerWebModule(DemoWebModule, 'ExpoExampleRuntimeWebAudit');
    const module = first as unknown as DemoWebModule;
    const entries = [
      '1. 当前平台：web',
      `2. 两次注册返回同一实例：${String(first === second)}`,
      `3. module.readLabel() -> ${module.readLabel()}`,
    ];
    setLog(entries);
    assertResult(
      first === second && module.readLabel() === 'Expo Web',
      'Web 模块注册或单例返回异常'
    );
    return entries.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            该接口为 @platform web 专用；需在 Web 版 Demo 上执行，非 Web 平台将判定为条件不满足。
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 点击「注册 Web 测试模块」。</Text>
          <Text style={styles.text}>2. 在 Web 端查看步骤日志与单例判定；原生端确认显示条件不满足。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="注册 Web 测试模块">
        <DataRow label="当前平台" value={String(Platform.OS)} />
        <DataRow label="适用平台" value="@platform web" />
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
          label="注册 Web 测试模块"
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
