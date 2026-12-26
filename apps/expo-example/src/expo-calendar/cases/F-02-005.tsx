import * as API from 'expo-calendar';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { permissionSummary } from '../calendarFixtures';

const expected =
  'iOS 上刷新并返回提醒权限对象；HarmonyOS / Android 上 Hook 安全降级返回 denied，且用例进入「条件不满足」。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [, , refresh] = API.useRemindersPermissions({ get: false });

  async function verify() {
    if (Platform.OS !== 'ios') {
      const fallback = await refresh();
      assertResult(
        fallback.status === 'denied' && !fallback.granted && !fallback.canAskAgain,
        '非 iOS 平台 Hook 降级返回值异常：' + JSON.stringify(fallback)
      );
      throw new CaseConditionError(
        `该 Hook（useRemindersPermissions）为 iOS 平台特有（提醒事项权限），当前平台（${Platform.OS}）不适用（已验证安全降级返回 denied）；日历权限请使用 useCalendarPermissions。`
      );
    }
    return permissionSummary(await refresh());
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>仅 iOS 平台支持提醒事项权限 Hook；HarmonyOS 与 Android 不适用本接口。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {
            '1. 点击「刷新提醒权限 Hook」。\n2. 在 HarmonyOS 上确认程序先校验 Hook 安全降级返回 denied，再进入「条件不满足」，无崩溃。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="刷新提醒权限 Hook">
        <ActionButton
          label="刷新提醒权限 Hook"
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
