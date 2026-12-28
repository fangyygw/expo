import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CodedError, Platform, requireNativeModule } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

type CryptoErrorProbe = {
  digestString(algorithm: string, data: string, options: { encoding: string }): string;
  digestStringAsync(
    algorithm: string,
    data: string,
    options: { encoding: string }
  ): Promise<string>;
};

const expected =
  '调用原生模块传入非法参数时，同步与异步方法均回传非空错误码与错误信息，且与 CodedError 兼容。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [log, setLog] = useState<string[]>([]);

  async function verify() {
    const crypto = requireNativeModule<CryptoErrorProbe>('ExpoCrypto');

    let syncError: (Error & { code?: string }) | undefined;
    try {
      crypto.digestString('INVALID_ALGO', 'expo', { encoding: 'hex' });
    } catch (error) {
      syncError = error as Error & { code?: string };
    }

    let asyncError: (Error & { code?: string }) | undefined;
    try {
      await crypto.digestStringAsync('INVALID_ALGO', 'expo', { encoding: 'hex' });
    } catch (error) {
      asyncError = error as Error & { code?: string };
    }

    const wrapped =
      syncError instanceof CodedError
        ? syncError
        : new CodedError(syncError?.code ?? '', syncError?.message ?? '');

    const entries = [
      `1. 同步 digestString 异常 -> code=${String(syncError?.code)}, message=${String(syncError?.message)}`,
      `2. 异步 digestStringAsync 异常 -> code=${String(asyncError?.code)}, message=${String(asyncError?.message)}`,
      `3. CodedError 兼容 -> instanceof Error=${String(wrapped instanceof Error)}, instanceof CodedError=${String(wrapped instanceof CodedError)}, code=${wrapped.code}`,
    ];
    setLog(entries);

    assertResult(
      syncError instanceof Error &&
        typeof syncError.code === 'string' &&
        syncError.code.length > 0 &&
        syncError.message.length > 0,
      `同步原生错误回传异常：${String(syncError)}`
    );
    assertResult(
      asyncError instanceof Error &&
        typeof asyncError.code === 'string' &&
        asyncError.code.length > 0 &&
        asyncError.message.length > 0,
      `异步原生错误回传异常：${String(asyncError)}`
    );
    assertResult(
      wrapped instanceof Error &&
        wrapped instanceof CodedError &&
        wrapped.code === syncError.code,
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
            Android / iOS / HarmonyOS 均通用：宿主需已注册 ExpoCrypto 原生模块。
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 点击「核对原生错误码回传」。</Text>
          <Text style={styles.text}>
            2. 向 ExpoCrypto.digestString 与 digestStringAsync 传入非法算法名，核对同步与异步均回传带 code 的错误。
          </Text>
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
