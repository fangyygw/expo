import * as API from 'expo-notifications';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { intervalTrigger } from '../notificationFixtures';

const expected =
  '60 秒间隔返回未来时间戳；过去日期返回 null 或被拒绝；非法触发参数（负数间隔、越界小时）抛出错误。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const before = Date.now();
    const future = await API.getNextTriggerDateAsync(intervalTrigger(60));
    assertResult(future !== null && future > before, '无法计算有效间隔的触发时间。');

    const past = new Date(Date.now() - 86400000);
    let pastResult = '';
    try {
      const previous = await API.getNextTriggerDateAsync({
        type: API.SchedulableTriggerInputTypes.DATE,
        date: past,
      });
      assertResult(previous === null, `过去日期预期返回 null，实际：${String(previous)}`);
      pastResult = '过去日期返回 null';
    } catch (error) {
      const msg = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
      const code = (error as { code?: unknown } | null)?.code;
      if (code === 'ERR_NOTIFICATIONS_INVALID_CALENDAR_TRIGGER' || /Invalid trigger/i.test(msg)) {
        pastResult = '过去日期被拒绝（ERR_NOTIFICATIONS_INVALID_CALENDAR_TRIGGER）';
      } else {
        throw error;
      }
    }

    let negRejected = false;
    try {
      await API.getNextTriggerDateAsync(intervalTrigger(-5));
    } catch {
      negRejected = true;
    }
    assertResult(negRejected, '负数间隔触发器（seconds=-5）未被拒绝。');

    let badHourRejected = false;
    try {
      await API.getNextTriggerDateAsync({
        type: API.SchedulableTriggerInputTypes.DAILY,
        hour: 25,
        minute: 0,
      });
    } catch {
      badHourRejected = true;
    }
    assertResult(badHourRejected, '越界小时触发器（hour=25）未被拒绝。');

    let nullRejected = false;
    try {
      await API.getNextTriggerDateAsync(null as unknown as API.SchedulableNotificationTriggerInput);
    } catch {
      nullRejected = true;
    }
    assertResult(nullRejected, 'null 触发器未被 getNextTriggerDateAsync 拒绝。');

    return `60s 未来时间有效；${pastResult}；seconds=-5 已拒绝；hour=25 已拒绝；null 触发器已拒绝。`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'纯时间计算边界校验，无需通知权限，不会创建或展示任何通知。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「验证无效触发时间输入」，依次校验 60s 正向间隔、过去日期、负数间隔、越界小时与 null 触发器。'}</Text>
        <Text>{'2. 在「执行结果」核对各项边界结果。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="验证无效触发时间输入">
        <ActionButton
          label="验证无效触发时间输入"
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
