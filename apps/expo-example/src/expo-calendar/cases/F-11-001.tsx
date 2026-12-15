import {
  createCalendar,
  requestCalendarPermissions,
  ExpoCalendarEvent,
  Frequency,
} from 'expo-calendar';
import { DataCase } from '../../validation/dataCases';
import { uuid } from 'expo-modules-core';
export default function CalendarCheck() {
  return (
    <DataCase
      name="重复日程和相对提醒"
      detail="使用独立本地日历创建一条明天开始、每周重复三次的测试日程，不邀请真实联系人。"
      request={() => requestCalendarPermissions(false)}
      execute={async (note) => {
        const title = 'ExpoTest' + uuid.v4().slice(0, 8);
        const calendar = await createCalendar({ title });
        note('已创建 ' + title);
        try {
          const start = new Date(Date.now() + 86400000);
          start.setSeconds(0, 0);
          const event = await calendar.createEvent({
            title,
            startDate: start,
            endDate: new Date(start.getTime() + 3600000),
            alarms: [{ relativeOffset: -15 }],
            recurrenceRule: {
              frequency: Frequency.WEEKLY,
              occurrence: 3,
              daysOfTheWeek: [{ dayOfTheWeek: start.getDay() + 1 }],
            },
          });
          try {
            const saved = await ExpoCalendarEvent.get(event.id);
            if (
              saved.recurrenceRule?.frequency !== Frequency.WEEKLY ||
              saved.recurrenceRule?.occurrence !== 3 ||
              saved.alarms?.[0]?.relativeOffset !== -15
            )
              throw new Error('重复规则或提前提醒回读不符');
            note('周重复三次，提前 15 分钟');
            await saved.update({ alarms: [{ relativeOffset: -5 }] });
            if ((await ExpoCalendarEvent.get(saved.id)).alarms?.[0]?.relativeOffset !== -5)
              throw new Error('提醒修改未生效');
            note('已更新为提前 5 分钟');
          } finally {
            await event.delete();
            note('日程已删除');
          }
        } finally {
          await calendar.delete();
          note('临时日历已删除');
        }
        return '重复日程、提醒修改与清理均完成。';
      }}
    />
  );
}
