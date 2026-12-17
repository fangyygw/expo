import { StyleSheet, Text, View } from 'react-native';
import { AESEncryptionKey, aesDecryptAsync, aesEncryptAsync } from 'expo-crypto';
import { assertResult } from '../../validation/publicTypes';
import { releaseTestKey } from '../releaseTestKey';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '恢复 0,2,5,255，Base64 为 AAIF/w==。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const key = await AESEncryptionKey.generate();
    try {
      const sealed = await aesEncryptAsync(Uint8Array.of(0, 2, 5, 255), key);
      const bytes = await aesDecryptAsync(sealed, key);
      const base64 = await aesDecryptAsync(sealed, key, { output: 'base64' });
      assertResult(
        bytes instanceof Uint8Array && bytes.join(',') === '0,2,5,255' && base64 === 'AAIF/w==',
        '解密字节或 Base64 不匹配'
      );
      return '字节：' + bytes.join(',') + '\nBase64：' + base64;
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
          <Text style={styles.text}>{'1. 点击「解密并比较格式」。'}</Text>
          <Text style={styles.text}>{'2. 核对 Result 中的原始字节和 Base64 编码。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'解密为字节与 Base64'}>
        <ActionButton
          label={'解密并比较格式'}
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
