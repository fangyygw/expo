import * as store from 'expo-secure-store';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "返回布尔值。true 表示当前设备录入了符合条件的认证方式，false 表示当前条件不满足。";

export default function TestCase() {
  const { run, state } = useCaseResult();

  async function test() {
    const available = store.canUseBiometricAuthentication();
    if (typeof available !== 'boolean') throw new Error('生物认证能力应返回布尔值');
    return 'canUseBiometricAuthentication = ' + String(available);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用 Android、iOS 或已适配的鸿蒙宿主。在系统设置核对当前生物认证录入状态。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取生物认证能力」。\n2. 在「执行结果」核对：返回布尔值。true 表示当前设备录入了符合条件的认证方式，false 表示当前条件不满足。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="读取生物认证能力">
        <ActionButton
          label="读取生物认证能力"
          disabled={state.phase === 'running'}
          onPress={() => void run(test)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}
