import { StyleSheet, Text, View } from 'react-native';
import { AESEncryptionKey, aesEncryptAsync } from 'expo-crypto';
import { assertResult } from '../../validation/publicTypes';
import { releaseTestKey } from '../releaseTestKey';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '加密返回 32 字节封装，组成长度为 12 + 4 + 16。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const key = await AESEncryptionKey.generate();
    try {
      const sealed = await aesEncryptAsync(Uint8Array.of(0, 2, 5, 255), key);
      const ciphertext = await sealed.ciphertext();
      assertResult(
        ciphertext instanceof Uint8Array &&
          ciphertext.length === 4 &&
          sealed.ivSize === 12 &&
          sealed.tagSize === 16 &&
          sealed.combinedSize === 32,
        '加密封装长度异常'
      );
      return (
        'IV：' +
        sealed.ivSize +
        ' 字节\n密文：' +
        ciphertext.length +
        ' 字节\n标签：' +
        sealed.tagSize +
        ' 字节\n合并：' +
        sealed.combinedSize +
        ' 字节'
      );
    } finally {
      releaseTestKey(key);
    }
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
          <Text style={styles.text}>{'1. 点击「加密测试字节」。'}</Text>
          <Text style={styles.text}>
            {'2. 查看 Result，核对 12 字节 IV、4 字节密文、16 字节标签和 32 字节合并数据。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'加密内置字节'}>
        <ActionButton
          label={'加密测试字节'}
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
