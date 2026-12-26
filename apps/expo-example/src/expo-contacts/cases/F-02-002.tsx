import { Platform, Text } from 'react-native';
import { isAvailableAsync } from 'expo-contacts/legacy';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = 'expo-contacts/legacy 的 isAvailableAsync() 返回布尔值，iOS / Android / HarmonyOS 上返回 true。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const value = await isAvailableAsync();
    assertResult(typeof value === 'boolean', '可用性类型错误。');
    if (Platform.OS !== 'web') {
      assertResult(value === true, `${Platform.OS} 上通讯录模块应返回可用（true）。`);
    }
    return `expo-contacts/legacy isAvailableAsync() => ${String(value)}（平台：${Platform.OS}）`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'无需授予通讯录权限；调用 expo-contacts/legacy 导出的 isAvailableAsync() 检测原生模块可用性。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「isAvailableAsync」。\n2. 在「执行结果」核对返回值是否为布尔值（原生移动平台应为 true）。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'isAvailableAsync'}>
        <ActionButton
          label={'isAvailableAsync'}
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
