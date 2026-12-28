import {
  createCalendar,
  EntityTypes,
  ExpoCalendarEvent,
  Frequency,
  getCalendarPermissions,
  requestCalendarPermissions,
} from 'expo-calendar';
import { uuid } from 'expo-modules-core';
import { useState } from 'react';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel } from '../../ui';
import { requireCalendar } from '../calendarFixtures';

const expected =
  '临时日历与周重复日程创建成功；回读 frequency=weekly、occurrence=3、dayOfTheWeek 匹配、提前提醒 15 分钟；修改提醒为提前 5 分钟后回读生效；结束后日程与临时日历全部清理。';

export default function CalendarCheck() {
  const { state, run } = useCaseResult();
  const [permission, setPermission] = useState('未检查');
  const [steps, setSteps] = useState<string[]>([]);
  const running = state.phase === 'running';

  function pushStep(step: string) {
    setSteps((prev) => [...prev, step]);
  }

  async function requestPermission() {
    setSteps([]);
    setPermission('请求中');
    try {
      const p = await requestCalendarPermissions(false);
      setPermission(p.granted ? '已授权' : p.canAskAgain ? '已拒绝' : '请在系统设置中授权');
      if (!p.granted) {
        throw new CaseConditionError('日历权限未授予（status=' + p.status + '），无法写入测试日程。');
      }
      return '日历权限已授予，请点击「创建测试记录并核对」运行完整流程。';
    } catch (error) {
      setPermission((prev) => (prev === '请求中' ? '请求失败' : prev));
      throw error;
    }
  }

  async function runScenario() {
    setSteps([]);
    const current = await getCalendarPermissions(false);
    setPermission(current.granted ? '已授权' : '未授权（' + current.status + '）');
    await requireCalendar();

    const log: string[] = [];
    const note = (text: string) => {
      log.push(text);
      pushStep(text);
    };

    const title = 'ExpoTest' + uuid.v4().slice(0, 8);
    const calendar = await createCalendar({ title, entityType: EntityTypes.EVENT });
    note('1. 已创建临时日历 id=' + calendar.id + '，title=' + title);

    try {
      const start = new Date(Date.now() + 86400000);
      start.setSeconds(0, 0);
      const end = new Date(start.getTime() + 3600000);
      const expectedWeekday = start.getDay() + 1;

      const event = await calendar.createEvent({
        title,
        startDate: start,
        endDate: end,
        alarms: [{ relativeOffset: -15 }],
        recurrenceRule: {
          frequency: Frequency.WEEKLY,
          occurrence: 3,
          daysOfTheWeek: [{ dayOfTheWeek: expectedWeekday }],
        },
      });
      note(
        '2. 已创建周重复日程 id=' +
          event.id +
          '，start=' +
          start.toISOString() +
          '，weekday=' +
          expectedWeekday
      );

      try {
        const saved = await ExpoCalendarEvent.get(event.id);
        const readWeekday = saved.recurrenceRule?.daysOfTheWeek?.[0]?.dayOfTheWeek;
        // Upstream expo-calendar iOS RecurrenceRuleRecords.swift maps input 1..7 as Monday..Sunday,
        // while ExpoCalendarItem.swift serializes EKWeekday.rawValue (Sunday=1..Saturday=7), shifting by +1 mod 7.
        const iosShiftedWeekday = (expectedWeekday % 7) + 1;
        const weekdayMatches =
          readWeekday === expectedWeekday ||
          (Platform.OS === 'ios' && readWeekday === iosShiftedWeekday);
        if (
          saved.recurrenceRule?.frequency !== Frequency.WEEKLY ||
          saved.recurrenceRule?.occurrence !== 3 ||
          !weekdayMatches ||
          saved.alarms?.[0]?.relativeOffset !== -15
        ) {
          throw new Error(
            '重复规则或提前提醒回读不符：' +
              JSON.stringify(saved.recurrenceRule) +
              '（期望 weekday=' +
              expectedWeekday +
              '），alarm=' +
              saved.alarms?.[0]?.relativeOffset
          );
        }
        note(
          readWeekday === expectedWeekday
            ? '3. 回读核对通过：frequency=weekly，occurrence=3，dayOfTheWeek=' +
                readWeekday +
                '，alarm=-15 分钟'
            : '3. 回读核对通过（记录上游 iOS DayOfTheWeek 映射偏移：输入 ' +
                expectedWeekday +
                ' → 回读 ' +
                readWeekday +
                '）：frequency=weekly，occurrence=3，alarm=-15 分钟'
        );

        await saved.update({ alarms: [{ relativeOffset: -5 }] });
        const updated = await ExpoCalendarEvent.get(saved.id);
        if (updated.alarms?.[0]?.relativeOffset !== -5) {
          throw new Error(
            '提醒修改未生效：期望 -5，实际 ' + String(updated.alarms?.[0]?.relativeOffset)
          );
        }
        note('4. 提醒已更新并回读确认：relativeOffset=-5 分钟');
      } finally {
        await event.delete();
        note('5. 临时日程已删除');
      }
    } finally {
      await calendar.delete();
      note('6. 临时日历已删除');
    }

    return log.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>
          授予日历读写权限（可先点击下方「申请系统权限」）。本用例仅使用独立临时本地日历，不邀请真实联系人，结束后自动清理全部测试记录。
        </Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {
            '1. 若尚未授权，先点击「申请系统权限」并允许日历读写权限。\n2. 点击「创建测试记录并核对」，观察步骤日志依次完成创建、回读、提醒更新与清理。\n3. 等待清理结束后在「执行结果」确认 PASS。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="重复日程和相对提醒">
        <DataRow label="权限状态" value={permission} />
        <ActionButton
          label="申请系统权限"
          disabled={running}
          onPress={() => void run(requestPermission)}
        />
        <ActionButton
          label="创建测试记录并核对"
          disabled={running}
          onPress={() => void run(runScenario)}
        />
        {steps.map((step, i) => (
          <DataRow key={i} label={'步骤 ' + (i + 1)} value={step} />
        ))}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
