import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withCalendar } from '../calendarFixtures';

const expected =
  '系统「新建日程」表单正常弹出且预填标题可见；点击取消/返回后前置断言通过（action=canceled 且 id=null，或 done），进入待人工审核供确认系统界面表现。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withCalendar(async (calendar) => {
      const startDate = new Date(Date.now() + 86400000);
      startDate.setSeconds(0, 0);
      const endDate = new Date(startDate.getTime() + 3600000);
      const result = await calendar.addEventWithForm({
        title: 'Expo新建日程表单测试',
        startDate,
        endDate,
        notes: '请直接取消返回，无需保存',
      });
      assertResult(
        result.action === 'canceled' || result.action === 'done',
        `此场景请点击取消/返回关闭表单（实际 action=${result.action}，id=${String(result.id)}）。`
      );
      if (result.action === 'canceled') {
        assertResult(result.id === null, `取消表单时 id 应为 null，实际为 ${String(result.id)}`);
      }
      return `系统表单已关闭：action=${result.action}，id=${String(result.id)}（请目视确认系统日程表单已正常弹出并显示预填标题）`;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>已授予日历读写权限。此用例使用临时本地日历唤起系统表单，结束时自动删除临时日历。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {
            '1. 点击「打开新建日程表单」。\n2. 目视确认系统「新建日程」界面正常弹出，且标题预填为「Expo新建日程表单测试」。\n3. 点击系统界面的取消/返回按钮（不要保存）。\n4. 确认「执行结果」前置校验通过后进入「待人工审核」。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="打开新建日程表单">
        <ActionButton
          label="打开新建日程表单"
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
