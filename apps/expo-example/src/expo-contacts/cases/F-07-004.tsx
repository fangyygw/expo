import { Platform, Text } from 'react-native';
import * as API from 'expo-contacts';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '同步返回布尔值；ContactAccessButton 仅 iOS 18+ 可用，旧版 iOS / Android / HarmonyOS 上稳定返回 false，不弹窗且无需权限。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const result = API.ContactAccessButton.isAvailable();
    assertResult(typeof result === 'boolean', '可用性未返回布尔值。');
    const isSupported = Platform.OS === 'ios' && parseInt(String(Platform.Version), 10) >= 18;
    if (!isSupported) {
      assertResult(result === false, `${Platform.OS} 上 ContactAccessButton.isAvailable() 应返回 false。`);
    }
    return (
      `ContactAccessButton.isAvailable() => ${String(result)}` +
      (isSupported ? '（iOS 18+ 可用）' : `（仅 iOS 18+ 支持，当前平台 ${Platform.OS} 按预期不可用）`)
    );
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'无需授予通讯录权限；ContactAccessButton 为 iOS 18+ 专属 SwiftUI 组件。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「ContactAccessButton.isAvailable」。\n2. 在「执行结果」确认同步返回布尔值（非 iOS 18+ 应为 false，无弹窗）。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'ContactAccessButton.isAvailable'}>
        <ActionButton
          label={'ContactAccessButton.isAvailable'}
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
