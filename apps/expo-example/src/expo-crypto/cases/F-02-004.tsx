import { StyleSheet, Text, View } from 'react-native';
import { AESEncryptionKey } from 'expo-crypto';
import { assertResult } from '../../validation/publicTypes';
import { releaseTestKey } from '../releaseTestKey';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = 'hex 为 000102030405060708090a0b0c0d0e0f，Base64 为 AAECAwQFBgcICQoLDA0ODw==。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const raw = Uint8Array.from({ length: 16 }, (_, i) => i);
    const hex = '000102030405060708090a0b0c0d0e0f';
    const key = await AESEncryptionKey.import(raw);
    try {
      const actualHex = await key.encoded('hex');
      const base64 = await key.encoded('base64');
      assertResult(actualHex === hex && base64 === 'AAECAwQFBgcICQoLDA0ODw==', '密钥编码不匹配');
      return (
        'hex（' +
        actualHex.length +
        '）：' +
        actualHex +
        '\nBase64（' +
        base64.length +
        '）：' +
        base64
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
          <Text style={styles.text}>{'1. 点击「导出两种编码」。'}</Text>
          <Text style={styles.text}>{'2. 查看 Result 中的两个编码值及各自长度。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取编码后的密钥'}>
        <ActionButton
          label={'导出两种编码'}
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
