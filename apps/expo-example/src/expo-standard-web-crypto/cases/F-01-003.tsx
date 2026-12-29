import { StyleSheet, Text, View } from 'react-native';
import webCrypto from 'expo-standard-web-crypto';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected =
  '空数组与 Int32Array 原地返回原引用；Float32Array 抛出 TypeError；65537 字节数组抛出 QuotaExceededError（code=22）。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const cryptoApi: {
      getRandomValues(
        array:
          | Uint8Array<ArrayBuffer>
          | Int32Array<ArrayBuffer>
          | Float32Array<ArrayBuffer>
      ): unknown;
    } = webCrypto;

    const empty = new Uint8Array(0);
    assertResult(cryptoApi.getRandomValues(empty) === empty, '空数组未保留原引用');

    const signed = new Int32Array(8);
    const filledSigned = cryptoApi.getRandomValues(signed);
    assertResult(
      filledSigned === signed && signed.some((v) => v !== 0),
      'Int32Array 未原地填充非零随机值'
    );

    let floatRejected = false;
    try {
      cryptoApi.getRandomValues(new Float32Array(4));
    } catch (error) {
      floatRejected = error instanceof TypeError;
    }
    assertResult(floatRejected, 'Float32Array 未按预期抛出 TypeError');

    let quotaRejected = false;
    let quotaCode: number | undefined;
    try {
      cryptoApi.getRandomValues(new Uint8Array(65537));
    } catch (error) {
      const err = error as { name?: string; code?: number };
      quotaCode = err?.code;
      quotaRejected = err?.name === 'QuotaExceededError' || err?.code === 22;
    }
    assertResult(quotaRejected, '超 65536 字节数组未按预期抛出 QuotaExceededError');

    return (
      '空 Uint8Array(0)：保留原引用\nInt32Array(8)：非零 ' +
      signed.filter((v) => v !== 0).length +
      ' 项且保留引用\nFloat32Array(4)：已抛出 TypeError\nUint8Array(65537)：已抛出 QuotaExceededError (code=' +
      String(quotaCode ?? 'none') +
      ')'
    );
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'无需额外权限，直接使用内置边界测试数组执行。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「执行边界与异常校验」。'}</Text>
          <Text style={styles.text}>
            {'2. 核对空数组、有符号整数数组、浮点数组和超限长度数组的验证结果。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'参数边界与异常校验'}>
        <ActionButton
          label={'执行边界与异常校验'}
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
