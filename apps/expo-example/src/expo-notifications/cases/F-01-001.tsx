import * as API from 'expo-notifications';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  '授权状态符合 PermissionStatus 枚举，granted 与 status === "granted" 一致，canAskAgain 为布尔值；iOS 相关枚举导出完整。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const allowedStatuses = [
      API.PermissionStatus.GRANTED,
      API.PermissionStatus.DENIED,
      API.PermissionStatus.UNDETERMINED,
    ];
    assertResult(
      API.IosAuthorizationStatus.AUTHORIZED !== undefined &&
        API.IosAlertStyle.BANNER !== undefined &&
        API.IosAllowsPreviews.ALWAYS !== undefined,
      'iOS 权限相关枚举导出不完整。'
    );
    const value = await API.getPermissionsAsync();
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
        <Text>{'可在 iOS / Android / HarmonyOS 三端运行；本接口为只读查询，不会弹出系统权限弹窗。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「读取通知权限」。'}</Text>
        <Text>{'2. 在「执行结果」核对 status、granted、canAskAgain 字段。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="读取通知权限">
        <ActionButton
          label="读取通知权限"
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
