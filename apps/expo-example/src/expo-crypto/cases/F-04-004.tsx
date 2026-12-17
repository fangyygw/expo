import { StyleSheet, Text, View } from 'react-native';
import { AESSealedData } from 'expo-crypto';
import { assertResult } from '../../validation/publicTypes';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '合并字节与固定样本一致，Base64 为 AQEBAQEBAQEBAQEBBwgJAgICAgICAgICAgICAgICAg==。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const iv = new Uint8Array(12).fill(1);
    const ciphertext = Uint8Array.of(7, 8, 9);
    const tag = new Uint8Array(16).fill(2);
    const data = AESSealedData.fromParts(iv, ciphertext, tag);
    const bytes = await data.combined();
    const base64 = await data.combined('base64');
    function equal(actual: Uint8Array | string, expectedBytes: Uint8Array) {
      return actual instanceof Uint8Array && actual.join(',') === expectedBytes.join(',');
    }
    assertResult(
      equal(bytes, Uint8Array.of(...iv, ...ciphertext, ...tag)) &&
        base64 === 'AQEBAQEBAQEBAQEBBwgJAgICAgICAgICAgICAgICAg==',
      '合并字节或 Base64 不匹配'
    );
    return '字节数：' + bytes.length + '\nBase64：' + base64;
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
          <Text style={styles.text}>{'1. 点击「读取合并数据」。'}</Text>
          <Text style={styles.text}>{'2. 核对字节长度为 31，Base64 编码与样本一致。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取合并封装数据'}>
        <ActionButton
          label={'读取合并数据'}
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
