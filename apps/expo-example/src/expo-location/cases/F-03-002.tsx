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

const expected =
  '授权状态字段有效且相互一致；若当前平台或测试包未配置后台定位权限则返回「条件不满足」。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    try {
      return permissionSummary(await API.getBackgroundPermissionsAsync());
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
        <Text>{'使用安装了定位模块的测试设备（iOS / Android / HarmonyOS 通用）。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「查询后台定位权限」。程序读取当前授权。'}</Text>
        <Text>{'2. 在「执行结果」核对 status、granted 和 canAskAgain。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="查询后台定位权限">
        <ActionButton
          label="查询后台定位权限"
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
