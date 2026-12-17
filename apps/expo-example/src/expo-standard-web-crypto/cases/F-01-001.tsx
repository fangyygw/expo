import { StyleSheet, Text, View } from 'react-native';
import webCrypto from 'expo-standard-web-crypto';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '两种数组均保留原引用，且出现非零元素。元素值每次可不同。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const crypto: {
      getRandomValues(array: Uint8Array<ArrayBuffer> | Uint16Array<ArrayBuffer>): unknown;
    } = webCrypto;
    const bytes = new Uint8Array(32);
    const words = new Uint16Array(16);
    assertResult(
      crypto.getRandomValues(bytes) === bytes && crypto.getRandomValues(words) === words,
      '未保留传入数组引用'
    );
    const byteCount = bytes.filter((v) => v !== 0).length;
    const wordCount = words.filter((v) => v !== 0).length;
    assertResult(byteCount > 0 && wordCount > 0, '随机数组仍全部为零');
    return (
      'Uint8Array：32 项，非零 ' +
      byteCount +
      '，前四项 ' +
      bytes.slice(0, 4).join(',') +
      '\nUint16Array：16 项，非零 ' +
      wordCount +
      '，前四项 ' +
      words.slice(0, 4).join(',') +
      '\n两个引用均一致'
    );
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用空的整数数组作为测试数据。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「填充两种整数数组」。'}</Text>
          <Text style={styles.text}>
            {'2. 核对 Result 中两种数组的长度、是否保留引用，以及各自的非零元素数。'}
          </Text>
          <Text style={styles.text}>{'3. 可重复执行，比较计数或前四个元素。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'原地填充随机数组'}>
        <ActionButton
          label={'填充两种整数数组'}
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
