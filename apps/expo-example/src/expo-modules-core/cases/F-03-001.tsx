import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CodedError, Platform, UnavailabilityError } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const expected =
  'CodedError 正确保留 code/info/message 且继承 Error；UnavailabilityError 的 code 为 ERR_UNAVAILABLE 且继承 CodedError。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [log, setLog] = useState<string[]>([]);

  async function verify() {
    const coded = new CodedError('ERR_AUDIT_DEMO', 'demo error message');
    coded.info = { step: 1, tag: 'audit' };
    const unavailable = new UnavailabilityError('DemoModule', 'demoMethod');
    unavailable.info = { reason: 'unsupported' };
    const entries = [
      `1. CodedError: instanceof Error=${String(coded instanceof Error)}, code=${coded.code}, message=${coded.message}`,
      `2. CodedError.info=${JSON.stringify(coded.info)}`,
      `3. UnavailabilityError: instanceof CodedError=${String(unavailable instanceof CodedError)}, code=${unavailable.code}`,
      `4. UnavailabilityError.message=${unavailable.message}`,
      `5. UnavailabilityError.info=${JSON.stringify(unavailable.info)}`,
    ];
    setLog(entries);
    assertResult(
      coded instanceof Error &&
        coded instanceof CodedError &&
        coded.code === 'ERR_AUDIT_DEMO' &&
        coded.message === 'demo error message' &&
        coded.info?.step === 1,
      'CodedError 属性或继承链异常'
    );
    assertResult(
      unavailable instanceof Error &&
        unavailable instanceof CodedError &&
        unavailable instanceof UnavailabilityError &&
        unavailable.code === 'ERR_UNAVAILABLE' &&
        unavailable.message.includes('DemoModule') &&
        unavailable.message.includes('demoMethod') &&
        unavailable.message.includes(String(Platform.OS)) &&
        unavailable.info?.reason === 'unsupported',
      'UnavailabilityError 属性或继承链异常'
    );
    return entries.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>仅在内存中实例化错误对象，无副作用或权限依赖。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 点击「核对错误类定义」。</Text>
          <Text style={styles.text}>2. 在日志和 Result 中核对继承链、code、info 与 message。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="CodedError 与 UnavailabilityError">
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
          label="核对错误类定义"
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
