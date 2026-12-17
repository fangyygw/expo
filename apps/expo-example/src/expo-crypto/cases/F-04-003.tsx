import { StyleSheet, Text, View } from 'react-native';
import { AESSealedData } from 'expo-crypto';
import { assertResult } from '../../validation/publicTypes';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '默认返回 3 字节，附标签返回 19 字节。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const iv = new Uint8Array(12).fill(1);
    const ciphertext = Uint8Array.of(7, 8, 9);
    const tag = new Uint8Array(16).fill(2);
    const data = AESSealedData.fromParts(iv, ciphertext, tag);
    const clean = await data.ciphertext();
    const tagged = await data.ciphertext({ includeTag: true });
    function equal(actual: Uint8Array | string, expectedBytes: Uint8Array) {
      return actual instanceof Uint8Array && actual.join(',') === expectedBytes.join(',');
    }
    assertResult(
      equal(clean, ciphertext) && equal(tagged, Uint8Array.of(...ciphertext, ...tag)),
      '密文或附带标签的字节异常'
    );
    return (
      '密文本体：' +
      clean.length +
      ' 字节 · ' +
      clean.toString() +
      '\n附标签：' +
      tagged.length +
      ' 字节 · ' +
      tagged.toString()
    );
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
          <Text style={styles.text}>{'1. 点击「读取两种密文」。'}</Text>
          <Text style={styles.text}>
            {'2. 核对默认返回 7,8,9，附标签后多出 16 个值为 2 的字节。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取密文与附加标签'}>
        <ActionButton
          label={'读取两种密文'}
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
