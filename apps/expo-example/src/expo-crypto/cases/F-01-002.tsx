import { StyleSheet, Text, View } from 'react-native';
import { getRandomBytesAsync } from 'expo-crypto';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '1024 字节请求成功，-1 抛出 TypeError。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const result = await getRandomBytesAsync(1024);
    assertResult(result instanceof Uint8Array && result.length === 1024, '随机字节长度或类型有误');
    const error = await getRandomBytesAsync(-1).then(
      () => null,
      (failure: unknown) => failure
    );
    assertResult(error instanceof TypeError, '负数请求未以 TypeError 拒绝');
    return '有效请求：' + result.length + ' 字节\n负数请求：' + error.name;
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
          <Text style={styles.text}>{'1. 点击「验证异步字节边界」。'}</Text>
          <Text style={styles.text}>{'2. 核对有效请求返回数量，以及传入 -1 时的错误类型。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'异步随机字节与边界'}>
        <ActionButton
          label={'验证异步字节边界'}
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
