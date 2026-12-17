import * as Calendar from 'expo-calendar';
import { Platform } from 'react-native';

import { CaseConditionError } from '../registry';
import { assertResult } from '../validation/publicTypes';

export function permissionSummary(value: Awaited<ReturnType<typeof Calendar.getCalendarPermissions>>) {
  assertResult(['granted', 'denied', 'undetermined'].includes(value.status) &&
    value.granted === (value.status === 'granted') && typeof value.canAskAgain === 'boolean', '日历权限返回字段错误。');
  return JSON.stringify(value);
}

export async function requireCalendar() {
  if (!(await Calendar.getCalendarPermissions()).granted) throw new CaseConditionError('请先允许日历读写权限。');
}

export async function requireIosCalendar() {
  if (Platform.OS !== 'ios') throw new CaseConditionError('当前接口仅 iOS 支持。');
  await requireCalendar();
}

async function testCalendar(run: (
  calendar: Calendar.ExpoCalendar,
  title: string,
  markDeleted: () => void
) => Promise<string>, entityType = Calendar.EntityTypes.EVENT) {
  const title = 'ExpoTest-' + Date.now() + Math.random().toString(36).slice(2, 6);
  const calendar = await Calendar.createCalendar({ title, entityType });
  let deleted = false;
  try {
    return await run(calendar, title, () => { deleted = true; });
  } finally {
    if (!deleted) await calendar.delete();
  }
}

export async function withCalendar(run: Parameters<typeof testCalendar>[0]) {
  await requireCalendar();
  return testCalendar(run);
}

type EventContext = {
  calendar: Calendar.ExpoCalendar;
  event: Calendar.ExpoCalendarEvent;
  start: Date;
  title: string;
  from: Date;
  to: Date;
};

export async function withEvent(run: (context: EventContext) => Promise<string>, recurring = false) {
  return withCalendar(async (calendar, title) => {
    const start = new Date(Date.now() + 86400000);
    start.setSeconds(0, 0);
    const endDate = new Date(start.getTime() + 3600000);
    const event = await calendar.createEvent({
      title, startDate: start, endDate,
      ...(recurring ? { recurrenceRule: { frequency: Calendar.Frequency.DAILY, occurrence: 2 } } : {}),
    });
    const from = new Date(start.getTime() - 3600000);
    const to = new Date(endDate.getTime() + 3600000);
    return run({ calendar, event, start, title, from, to });
  });
}

export const sampleAttendee: Parameters<Calendar.ExpoCalendarEvent['createAttendee']>[0] = {
  name: 'Expo sample',
  email: 'sample@example.invalid',
  role: Calendar.AttendeeRole.ATTENDEE,
  status: Calendar.AttendeeStatus.NONE,
  type: Calendar.AttendeeType.PERSON,
};

export async function withReminder(run: (context: {
  calendar: Calendar.ExpoCalendar;
  reminder: Calendar.ExpoCalendarReminder;
  title: string;
}) => Promise<string>) {
  if (Platform.OS !== 'ios') throw new CaseConditionError('提醒事项仅 iOS 支持。');
  if (!(await Calendar.getRemindersPermissions()).granted) throw new CaseConditionError('请先授予提醒事项权限。');
  return testCalendar(async (calendar, title) => {
    const reminder = await calendar.createReminder({ title });
    return run({ calendar, reminder, title });
  }, Calendar.EntityTypes.REMINDER);
}
