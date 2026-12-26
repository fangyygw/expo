import * as EASClient from 'expo-eas-client';
import { requireNativeModule } from 'expo-modules-core';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'deterministicUniformValue 为 [0, 1) 区间内的有限数字，且与原生 EASClient 返回值一致。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const value = EASClient.deterministicUniformValue;
    const native = requireNativeModule<{ deterministicUniformValue: number }>('EASClient');
    const nativeValue = native.deterministicUniformValue;
    assertResult(
      typeof value === 'number' && Number.isFinite(value) && value >= 0 && value < 1,
      `deterministicUniformValue 越界或非数字：${String(value)}`
    );
    assertResult(
      value === nativeValue,
      `JS 与原生采样值不一致：${String(value)} !== ${String(nativeValue)}`
    );
    return `deterministicUniformValue = ${value}\n范围校验 [0, 1)：true | 与原生一致：true`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'跨平台运行（iOS、Android、HarmonyOS），无需权限或网络。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「校验确定性采样值」。'}</Text>
        <Text>{'2. 在 Result 中核对数值范围与原生一致性。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="校验确定性均匀采样值 deterministicUniformValue">
        <ActionButton
          label="校验确定性采样值"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
