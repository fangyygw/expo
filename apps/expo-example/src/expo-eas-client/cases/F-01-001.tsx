import * as EASClient from 'expo-eas-client';
import { requireNativeModule } from 'expo-modules-core';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const expected =
  'clientID 为合法 UUID v4 字符串，多次读取与原生 EASClient.clientID 保持一致。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const id = String(EASClient.clientID ?? '');
    const native = requireNativeModule<{ clientID: string }>('EASClient');
    const nativeId = String(native.clientID ?? '');
    assertResult(UUID_V4.test(id), `clientID 不是合法 UUID v4：${id}`);
    assertResult(id === nativeId, `JS 与原生 clientID 不一致：${id} !== ${nativeId}`);
    return `clientID = ${id}\n与原生模块一致：true（UUID v4 校验通过）`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'跨平台运行（iOS、Android、HarmonyOS），无需权限或网络。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「读取 clientID」。'}</Text>
        <Text>{'2. 在 Result 中核对 UUID v4 格式与原生一致性。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="读取安装级持久化 clientID">
        <ActionButton
          label="读取 clientID"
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
