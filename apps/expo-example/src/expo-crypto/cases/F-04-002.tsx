import { StyleSheet, Text, View } from 'react-native';
import { AESSealedData } from 'expo-crypto';
import { assertResult } from '../../validation/publicTypes';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '两种构建结果均为 31 字节，序列均为 IV、密文、标签。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const iv = new Uint8Array(12).fill(1);
    const ciphertext = Uint8Array.of(7, 8, 9);
    const tag = new Uint8Array(16).fill(2);
    const split = AESSealedData.fromParts(iv, ciphertext, tag);
    const tagged = AESSealedData.fromParts(iv, Uint8Array.of(...ciphertext, ...tag), tag.length);
    const input = Uint8Array.of(...iv, ...ciphertext, ...tag);
    function equal(actual: Uint8Array | string, expectedBytes: Uint8Array) {
      return actual instanceof Uint8Array && actual.join(',') === expectedBytes.join(',');
    }
    assertResult(
      equal(await split.combined(), input) && equal(await tagged.combined(), input),
      '两种封装序列不同'
    );
    return (
      '分段标签：' +
      split.combinedSize +
      ' 字节\n附加标签：' +
      tagged.combinedSize +
      ' 字节\n合并序列完全一致'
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
          <Text style={styles.text}>{'1. 点击「比较两种构建方式」。'}</Text>
          <Text style={styles.text}>{'2. 查看两种方式的总长度和字节是否完全相同。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'从分段字节构建封装'}>
        <ActionButton
          label={'比较两种构建方式'}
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
