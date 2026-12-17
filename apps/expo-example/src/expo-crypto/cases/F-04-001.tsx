import { StyleSheet, Text, View } from 'react-native';
import { AESSealedData } from 'expo-crypto';
import { assertResult } from '../../validation/publicTypes';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = 'IV 为 12 字节，密文本体为 3 字节，标签为 16 字节，合并结果等于输入。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const iv = new Uint8Array(12).fill(1);
    const ciphertext = Uint8Array.of(7, 8, 9);
    const tag = new Uint8Array(16).fill(2);
    const input = Uint8Array.of(...iv, ...ciphertext, ...tag);
    const data = AESSealedData.fromCombined(input, { ivLength: 12, tagLength: 16 });
    function equal(actual: Uint8Array | string, expectedBytes: Uint8Array) {
      return actual instanceof Uint8Array && actual.join(',') === expectedBytes.join(',');
    }
    assertResult(
      data.combinedSize === 31 &&
        equal(await data.iv(), iv) &&
        equal(await data.ciphertext(), ciphertext) &&
        equal(await data.tag(), tag) &&
        equal(await data.combined(), input),
      '封装解析结果不匹配'
    );
    return (
      'IV：' +
      data.ivSize +
      ' 字节\n密文：3 字节\n标签：' +
      data.tagSize +
      ' 字节\n合并：' +
      data.combinedSize +
      ' 字节'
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
          <Text style={styles.text}>{'1. 点击「拆分合并数据」。'}</Text>
          <Text style={styles.text}>{'2. 查看 Result 的 IV、密文、标签长度和重组成品。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'解析合并的封装数据'}>
        <ActionButton
          label={'拆分合并数据'}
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
