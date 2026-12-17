import { StyleSheet, Text, View } from 'react-native';
import { digest, CryptoDigestAlgorithm } from 'expo-crypto';
import { assertResult } from '../../validation/publicTypes';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected =
  '返回 32 字节，摘要为 ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const value = await digest(CryptoDigestAlgorithm.SHA256, Uint8Array.of(97, 98, 99));
    const hex = Array.from(new Uint8Array(value), (byte) =>
      byte.toString(16).padStart(2, '0')
    ).join('');
    assertResult(
      value instanceof ArrayBuffer &&
        value.byteLength === 32 &&
        hex === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
      '二进制摘要与标准向量不符'
    );
    return '32 字节\n' + hex;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用内置测试数据，只在本页临时计算。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「计算字节摘要」。'}</Text>
          <Text style={styles.text}>{'2. 查看 Result 中的摘要字节数和十六进制值。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'计算二进制 SHA-256'}>
        <ActionButton
          label={'计算字节摘要'}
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
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
