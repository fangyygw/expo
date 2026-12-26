import * as API from 'expo-calendar';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { permissionSummary } from '../calendarFixtures';

const expected =
  'iOS 上弹出并返还提醒权限对象；HarmonyOS / Android 上因该 API 为 iOS 平台特有，应显示「条件不满足」。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'ios') {
      throw new CaseConditionError(
        `该 API（requestRemindersPermissions）为 iOS 平台特有（提醒事项权限），当前平台（${Platform.OS}）不适用；日历权限请使用 requestCalendarPermissions。`
      );
    }
    return permissionSummary(await API.requestRemindersPermissions());
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>仅 iOS 平台提供提醒事项权限；HarmonyOS 与 Android 不适用本接口。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {
            '1. 点击「申请提醒权限」。\n2. 在 HarmonyOS 上确认「执行结果」显示「条件不满足」及清晰说明，无崩溃。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="申请提醒权限">
        <ActionButton
          label="申请提醒权限"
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
