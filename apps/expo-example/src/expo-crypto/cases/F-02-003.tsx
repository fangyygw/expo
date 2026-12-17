import { StyleSheet, Text, View } from 'react-native';
import { AESEncryptionKey } from 'expo-crypto';
import { assertResult } from '../../validation/publicTypes';
import { releaseTestKey } from '../releaseTestKey';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '返回 Uint8Array，依次为 0 至 15。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const raw = Uint8Array.from({ length: 16 }, (_, i) => i);
    const key = await AESEncryptionKey.import(raw);
    try {
      const bytes = await key.bytes();
      assertResult(
        bytes instanceof Uint8Array && bytes.join(',') === raw.join(','),
        '密钥字节不匹配'
      );
      return bytes.length + ' 字节\n' + bytes.join(',');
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
          <Text style={styles.text}>{'1. 点击「导出密钥字节」。'}</Text>
          <Text style={styles.text}>{'2. 核对 Result 中的 16 个测试字节。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取密钥字节'}>
        <ActionButton
          label={'导出密钥字节'}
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
