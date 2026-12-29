import * as API from 'expo-notifications';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '授权状态符合 PermissionStatus，granted 与 status === "granted" 一致，canAskAgain 为布尔值。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const allowedStatuses = [
      API.PermissionStatus.GRANTED,
      API.PermissionStatus.DENIED,
      API.PermissionStatus.UNDETERMINED,
    ];
    const value = await API.requestPermissionsAsync();
    assertResult(
      allowedStatuses.includes(value.status) &&
        value.granted === (value.status === API.PermissionStatus.GRANTED) &&
        typeof value.canAskAgain === 'boolean',
      '通知权限返回字段不符：' + JSON.stringify(value)
    );
    return JSON.stringify({
      status: value.status,
      granted: value.granted,
      canAskAgain: value.canAskAgain,
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'可在 iOS / Android / HarmonyOS 三端运行；若尚未授权，系统会弹出通知授权弹窗。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「申请通知权限」，按需要允许或拒绝系统弹窗。'}</Text>
        <Text>{'2. 在「执行结果」核对授权字段。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="申请通知权限">
        <ActionButton
          label="申请通知权限"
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
