import { StyleSheet, Text, View } from 'react-native';
import { getRandomValues } from 'expo-crypto';
import { assertResult } from '../../validation/publicTypes';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '返回原 Uint8Array，长度保持 32，至少出现一个非零字节。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const input = new Uint8Array(32);
    const output = getRandomValues(input);
    const nonzero = input.filter((byte) => byte !== 0).length;
    assertResult(input === output && output.length === 32 && nonzero > 0, '填充结果或引用异常');
    return '引用一致 · 32 字节 · ' + nonzero + ' 个非零字节';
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
          <Text style={styles.text}>{'1. 点击「填充输入数组」。'}</Text>
          <Text style={styles.text}>{'2. 核对 Result 显示引用一致，非零字节数大于 0。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'原地写入随机值'}>
        <ActionButton
          label={'填充输入数组'}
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
