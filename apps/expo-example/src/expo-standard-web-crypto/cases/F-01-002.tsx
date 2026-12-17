import { StyleSheet, Text, View } from 'react-native';
import { polyfillWebCrypto } from 'expo-standard-web-crypto';
import { CaseConditionError } from '../../registry';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '已有 crypto 及其 getRandomValues 原引用保持一致，全局属性描述符未变化。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const before = globalThis.crypto;
    if (!before)
      throw new CaseConditionError('当前运行环境没有全局 crypto，首次安装分支需在隔离环境验证。');
    const method = before.getRandomValues;
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
    polyfillWebCrypto();
    const after = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
    assertResult(
      globalThis.crypto === before &&
        globalThis.crypto.getRandomValues === method &&
        descriptor?.get === after?.get &&
        descriptor?.set === after?.set &&
        descriptor?.value === after?.value &&
        descriptor?.configurable === after?.configurable &&
        descriptor?.enumerable === after?.enumerable &&
        descriptor?.writable === after?.writable,
      '已有全局对象或属性描述符发生变化'
    );
    return '全局对象及方法引用一致，属性描述符一致';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'当前运行环境已有 globalThis.crypto；缺少时页面显示条件未满足。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「验证保留全局 crypto」。'}</Text>
          <Text style={styles.text}>
            {'2. 核对 Result 中的全局对象、getRandomValues 引用和属性描述符比较结果。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'验证已有全局 Web Crypto'}>
        <ActionButton
          label={'验证保留全局 crypto'}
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
