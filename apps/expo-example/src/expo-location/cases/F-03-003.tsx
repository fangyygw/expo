import { Text } from 'react-native';
import * as API from 'expo-location';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import {
  errorCode,
  formatBackgroundConditionError,
  isBackgroundConditionCode,
  permissionSummary,
} from '../locationChecks';

const expected = '授权状态字段有效且相互一致；若当前平台或测试包未声明后台定位权限则显示「条件不满足」。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (!(await API.getForegroundPermissionsAsync()).granted) {
      throw new CaseConditionError('请先授予前台定位权限。');
    }
    try {
      return permissionSummary(await API.requestBackgroundPermissionsAsync());
    } catch (err) {
      const code = errorCode(err);
      if (isBackgroundConditionCode(code)) {
        throw new CaseConditionError(formatBackgroundConditionError(code, 'permission'));
      }
      throw err;
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>
          {'使用安装了定位模块的测试设备（iOS / Android / HarmonyOS 通用），并先授予前台定位。Android 11+ 与 HarmonyOS 可能打开系统设置页面，iOS 需在 Info.plist 配置后台定位权限。此用例只验证后台授权响应。'}
        </Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「申请后台定位」。若出现系统授权提示或设置页面，根据测试目标允许或拒绝。'}</Text>
        <Text>{'2. 在「执行结果」核对 status、granted 和 canAskAgain。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="申请后台定位">
        <ActionButton
          label="申请后台定位"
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
