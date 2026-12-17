import { StyleSheet, Text, View } from 'react-native';
import { uuid } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
const expected = '字符串和字节数组形式均返回 2ed6657d-e927-568b-95e1-2665a8aea6a2，15 字节输入抛出异常。';
export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const name = 'www.example.com';
    const namespace = '6ba7b810-9dad-11d1-80b4-00c04fd430c8';
    const bytes = Array.from(namespace.replaceAll('-', '').matchAll(/../g), ([hex]) =>
      Number.parseInt(hex, 16)
    );
    const fromString = uuid.v5(name, namespace);
    const fromBytes = uuid.v5(name, bytes);
    assertResult(
      fromString === '2ed6657d-e927-568b-95e1-2665a8aea6a2' && fromBytes === fromString,
      `UUID v5 不匹配。字符串结果 ${fromString}，字节数组结果 ${fromBytes}。`
    );
    let rejected = false;
    try {
      uuid.v5(name, bytes.slice(0, 15));
    } catch {
      rejected = true;
    }
    assertResult(rejected, '15 字节的命名空间应抛出异常。');
    return `字符串：${fromString}\n16 字节数组：${fromBytes}\n15 字节数组：已拒绝`;
  }
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用真机与 Demo 内置样例。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 点击「核对 UUID v5 标准向量」。页面使用 www.example.com，依次传入 DNS 命名空间的 UUID 字符串、16 字节数组和截短的 15 字节数组。</Text>
          <Text style={styles.text}>2. 在执行结果中核对两行 UUID，以及 15 字节数组被拒绝的提示。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'核对 UUID v5 标准向量'}>
        <ActionButton
          label={'核对 UUID v5 标准向量'}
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
  text: { color: palette.text, fontSize: 13, lineHeight: 20 },
});
