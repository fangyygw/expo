import { useState } from 'react';
import { StyleSheet, Text, TurboModuleRegistry, View, type TurboModule } from 'react-native';
import { CodedError, Platform } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

type HarmonyBridge = TurboModule & {
  invokeSync(name: string, method: string, args: string): string;
  invoke(name: string, method: string, args: string): Promise<string>;
};

const expected =
  '原生同步与异步桥接调用缺失方法时均回传 ERR_UNKNOWN_METHOD 错误码与非空错误信息，并可包装为 CodedError。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [log, setLog] = useState<string[]>([]);

  async function verify() {
    const os = String(Platform.OS);
    const bridge = TurboModuleRegistry.get<HarmonyBridge>('ExpoModulesCore');
    if (
      os !== 'harmony' ||
      !bridge ||
      typeof bridge.invokeSync !== 'function' ||
      typeof bridge.invoke !== 'function'
    ) {
      const msg = `当前平台 ${os} 未暴露 ExpoModulesCore invoke/invokeSync 桥接通道。`;
      setLog([msg]);
      throw new CaseConditionError(msg);
    }

    const syncRaw = bridge.invokeSync('ExpoApplication', '__expo_error_roundtrip__', '[]');
    const syncReply = JSON.parse(syncRaw) as { code?: string; error?: string };
    const asyncRaw = await bridge.invoke('ExpoApplication', '__expo_error_roundtrip__', '[]');
    const asyncReply = JSON.parse(asyncRaw) as { code?: string; error?: string };
    const wrapped = new CodedError(syncReply.code ?? '', syncReply.error ?? '');
    const entries = [
      `1. invokeSync 响应 -> code=${syncReply.code}, error=${syncReply.error}`,
      `2. invoke 异步响应 -> code=${asyncReply.code}, error=${asyncReply.error}`,
      `3. CodedError 包装 -> instanceof Error=${String(wrapped instanceof Error)}, code=${wrapped.code}`,
    ];
    setLog(entries);
    assertResult(
      syncReply.code === 'ERR_UNKNOWN_METHOD' &&
        typeof syncReply.error === 'string' &&
        syncReply.error.length > 0,
      `同步 ExpoError 回传异常：${syncRaw}`
    );
    assertResult(
      asyncReply.code === 'ERR_UNKNOWN_METHOD' &&
        typeof asyncReply.error === 'string' &&
        asyncReply.error.length > 0,
      `异步 ExpoError 回传异常：${asyncRaw}`
    );
    assertResult(
      wrapped instanceof Error && wrapped.code === 'ERR_UNKNOWN_METHOD',
      'CodedError 包装结果异常'
    );
    return entries.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            需在提供 ExpoModulesCore TurboModule invoke/invokeSync 桥接的宿主运行（非对应宿主显示条件不满足）。
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 点击「核对原生错误码回传」。</Text>
          <Text style={styles.text}>2. 用例安全调用不存在的原生方法名，验证同步与异步均返回 ERR_UNKNOWN_METHOD。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="原生 ExpoError 错误码回传">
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
          label="核对原生错误码回传"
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
