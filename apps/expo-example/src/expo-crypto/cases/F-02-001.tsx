import { StyleSheet, Text, View } from 'react-native';
import { AESEncryptionKey, AESKeySize } from 'expo-crypto';
import { assertResult } from '../../validation/publicTypes';
import { releaseTestKey } from '../releaseTestKey';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '两种密钥 size 与参数一致。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const sizes = [AESKeySize.AES128, AESKeySize.AES256];
    const actual = [];
    for (const size of sizes) {
      const key = await AESEncryptionKey.generate(size);
      try {
        assertResult(key.size === size, '生成的密钥位数不符');
        actual.push(key.size);
      } finally {
        releaseTestKey(key);
      }
    }
    return actual.join(' 位、') + ' 位';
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
          <Text style={styles.text}>{'1. 点击「生成两种密钥」。'}</Text>
          <Text style={styles.text}>{'2. 核对 Result 的两个位数分别为 128 和 256。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'生成指定长度的 AES 密钥'}>
        <ActionButton
          label={'生成两种密钥'}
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
