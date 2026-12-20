import { Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { isEditApiUnsupportedError, isHarmony, withEvent } from '../calendarFixtures';

const expected =
  'HarmonyOS API 26+（及 iOS/Android）上打开系统日程编辑页并返回 canceled/done 后进入待人工审核；HarmonyOS API < 26 因系统 CalendarKit 限制应显示「条件不满足」。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withEvent(async ({ event }) => {
      try {
        const result = await event.editInCalendar();
        assertResult(
          result.action === 'canceled' || result.action === 'done',
          `编辑表单未正常取消或关闭：action=${String(result.action)}`
        );
        return `系统编辑器已关闭：action=${result.action}，eventId=${event.id}（请目视确认系统编辑界面正常打开并返回）`;
      } catch (error) {
        if (isHarmony && isEditApiUnsupportedError(error)) {
          throw new CaseConditionError(
            '当前 HarmonyOS 设备系统版本低于 API 26，系统 CalendarKit.openEventEditPage 仅从 API 26 起支持（已按预期抛出 ERR_CALENDAR_EDIT_API）。如需修改日程，请使用 ExpoCalendarEvent.update 或在 API 26+ 设备复测。'
          );
        }
        throw error;
      }
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>
          已授予日历读写权限。HarmonyOS 端该能力依赖 CalendarKit.openEventEditPage（需系统 API 26+）；API 低于 26 的设备将返回「条件不满足」。临时测试日程与日历会在结束时自动删除。
        </Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {
            '1. 点击「打开测试日程编辑器」。\n2. 若设备为 API 26+，目视确认系统日程编辑页打开后取消返回，核对进入「待人工审核」。\n3. 若设备低于 API 26，确认「执行结果」清晰显示「条件不满足」及系统版本限制说明。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="打开测试日程编辑器">
        <ActionButton
          label="打开测试日程编辑器"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          state={state}
          expected={expected}
          manual
          ready={state.phase === 'success'}
        />
      </Panel>
    </>
  );
}
