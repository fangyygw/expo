import { StyleSheet, Text, View } from 'react-native';
import webCrypto, { polyfillWebCrypto } from 'expo-standard-web-crypto';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected =
  '若环境已有 globalThis.crypto，则原对象与描述符保持不变；若缺失，则首次安装成功、可填充随机数组、重复调用保持不变且测试后已还原。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const before = globalThis.crypto;
    if (!before) {
      try {
        polyfillWebCrypto();
        assertResult(
          globalThis.crypto === webCrypto &&
            typeof globalThis.crypto?.getRandomValues === 'function',
          '首次安装 polyfill 后 globalThis.crypto 无效'
        );
        const sample = new Uint8Array(16);
        const filled = globalThis.crypto.getRandomValues(sample);
        assertResult(
          filled === sample && sample.some((v) => v !== 0),
          'polyfill 安装后 getRandomValues 未能填充非零随机字节'
        );
        const installed = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
        polyfillWebCrypto();
        const after = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
        assertResult(
          globalThis.crypto === webCrypto &&
            installed?.get === after?.get &&
            installed?.set === after?.set &&
            installed?.value === after?.value &&
            installed?.configurable === after?.configurable &&
            installed?.enumerable === after?.enumerable &&
            installed?.writable === after?.writable,
          '重复调用 polyfill 后对象或属性描述符发生变化'
        );
      } finally {
        delete (globalThis as { crypto?: unknown }).crypto;
      }
      assertResult(typeof globalThis.crypto === 'undefined', '测试结束后未能还原全局 crypto 状态');
      return '首次安装 polyfill 成功（16 字节随机填充通过），重复调用保持不变，测试后已还原全局状态';
    }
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
    return '已有全局对象及方法引用一致，属性描述符一致';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'跨平台直接执行：环境已有 globalThis.crypto 时验证保留行为；环境缺失时临时验证安装、随机填充、幂等性并还原全局状态。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「验证全局 crypto Polyfill」。'}</Text>
          <Text style={styles.text}>
            {'2. 核对 Result 中对应分支（保留已有对象或首次安装并还原）的验证结果。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'验证全局 Web Crypto Polyfill'}>
        <ActionButton
          label={'验证全局 crypto Polyfill'}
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
