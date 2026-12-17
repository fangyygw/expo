import { StyleSheet, Text, View } from 'react-native';
import { AESSealedData } from 'expo-crypto';
import { assertResult } from '../../validation/publicTypes';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '返回 16 个值为 2 的字节，Base64 为 AgICAgICAgICAgICAgICAg==。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const iv = new Uint8Array(12).fill(1);
    const ciphertext = Uint8Array.of(7, 8, 9);
    const tag = new Uint8Array(16).fill(2);
    const data = AESSealedData.fromParts(iv, ciphertext, tag);
    const bytes = await data.tag();
    const base64 = await data.tag('base64');
    function equal(actual: Uint8Array | string, expectedBytes: Uint8Array) {
      return actual instanceof Uint8Array && actual.join(',') === expectedBytes.join(',');
    }
    assertResult(
      equal(bytes, tag) && base64 === 'AgICAgICAgICAgICAgICAg==',
      '字节或 Base64 不匹配'
    );
    return '字节数：' + bytes.length + ' · ' + bytes.toString() + '\nBase64：' + base64;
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
          <Text style={styles.text}>{'1. 点击「读取认证标签」。'}</Text>
          <Text style={styles.text}>{'2. 查看字节数、字节值和 Base64。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取认证标签'}>
        <ActionButton
          label={'读取认证标签'}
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
