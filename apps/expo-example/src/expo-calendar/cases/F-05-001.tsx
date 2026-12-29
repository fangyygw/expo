import * as API from 'expo-calendar';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'iOS 上弹出系统日历选择器并返回所选日历或 null；HarmonyOS / Android 上因 presentPicker 为 iOS 平台特有，应显示「条件不满足」。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'ios') {
      throw new CaseConditionError(
        `该 API（presentPicker）为 iOS 平台特有（系统日历选择器），当前平台（${Platform.OS}）不适用；如需让用户选择日历，请使用 getCalendars() 自行展示列表。`
      );
    }
    const chosen = await API.presentPicker();
    assertResult(chosen === null || Boolean(chosen.id), '选择器返回无效日历 ID。');
    return chosen ? `选择了日历 id=${chosen.id}，title=${chosen.title}` : '用户已取消选择（null）';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>仅 iOS 平台支持系统日历选择器（presentPicker）；HarmonyOS 与 Android 不适用。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {
            '1. 点击「打开系统日历选择器」。\n2. 在 Android / HarmonyOS 上确认「执行结果」显示「条件不满足」及推荐替代方案，无崩溃。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="打开系统日历选择器">
        <ActionButton
          label="打开系统日历选择器"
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
