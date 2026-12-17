import { StyleSheet, Text, View } from 'react-native';
import { AESEncryptionKey } from 'expo-crypto';
import { assertResult } from '../../validation/publicTypes';
import { releaseTestKey } from '../releaseTestKey';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '字节和十六进制两种输入均得到相同的 128 位密钥。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const raw = Uint8Array.from({ length: 16 }, (_, i) => i);
    const hex = '000102030405060708090a0b0c0d0e0f';
    for (const input of [raw, hex]) {
      const key =
        typeof input === 'string'
          ? await AESEncryptionKey.import(input, 'hex')
          : await AESEncryptionKey.import(input);
      try {
        assertResult(
          key.size === 128 && (await key.bytes()).join(',') === raw.join(','),
          '导入结果和固定样本不匹配'
        );
      } finally {
        releaseTestKey(key);
      }
    }
    return 'Uint8Array：128 位，字节匹配\n十六进制：128 位，字节匹配';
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
          <Text style={styles.text}>{'1. 点击「导入两种格式」。'}</Text>
          <Text style={styles.text}>
            {'2. 查看两种导入结果是否均为 128 位，以及导出的字节是否与样本一致。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'导入字节和十六进制密钥'}>
        <ActionButton
          label={'导入两种格式'}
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
