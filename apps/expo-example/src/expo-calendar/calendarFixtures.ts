import * as Calendar from 'expo-calendar';
import { Platform } from 'react-native';

import { CaseConditionError } from '../registry';
import { assertResult } from '../validation/publicTypes';

export const isHarmony = String(Platform.OS) === 'harmony';

export function permissionSummary(
  value: Awaited<ReturnType<typeof Calendar.getCalendarPermissions>>
) {
  assertResult(
    ['granted', 'denied', 'undetermined'].includes(value.status) &&
      value.granted === (value.status === 'granted') &&
      typeof value.canAskAgain === 'boolean',
    '日历权限返回字段错误：' + JSON.stringify(value)
  );
  return (
    'status = ' +
    value.status +
    '，granted = ' +
    value.granted +
    '，canAskAgain = ' +
    value.canAskAgain
  );
}

export async function requireCalendar() {
  const perm = await Calendar.getCalendarPermissions();
  if (!perm.granted) {
    throw new CaseConditionError(
      '未授予日历读写权限（当前 status = ' +
        perm.status +
        '）。请先执行 F-02-001 申请日历权限或在系统设置中开启后再测。'
    );
  }
}

export async function requireIosCalendar(apiName?: string, alternative?: string) {
  if (Platform.OS !== 'ios') {
    const label = apiName ? `（${apiName}）` : '';
    const alt = alternative ? `建议使用 ${alternative}。` : '';
    throw new CaseConditionError(
      `该 API${label}为 iOS 平台特有，当前平台（${Platform.OS}）不适用。${alt}`
    );
  }
  await requireCalendar();
}

export function isEditApiUnsupportedError(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false;
  }
  const candidate = error as { code?: unknown; message?: unknown };
  return (
    candidate.code === 'ERR_CALENDAR_EDIT_API' ||
    (typeof candidate.message === 'string' && candidate.message.includes('API 26'))
  );
}

async function testCalendar(
  run: (
    calendar: Calendar.ExpoCalendar,
    title: string,
    markDeleted: () => void
  ) => Promise<string>,
  entityType = Calendar.EntityTypes.EVENT,
  color?: string
) {
  const title = 'ExpoTest-' + Date.now() + Math.random().toString(36).slice(2, 6);
  const calendar = await Calendar.createCalendar({
    title,
    entityType,
    ...(color ? { color } : {}),
  });
  let deleted = false;
  try {
    return await run(calendar, title, () => {
      deleted = true;
    });
  } finally {
    if (!deleted) {
      await calendar.delete();
    }
  }
}

export async function withCalendar(
  run: Parameters<typeof testCalendar>[0],
  color?: string
) {
  await requireCalendar();
  return testCalendar(run, Calendar.EntityTypes.EVENT, color);
}

type EventContext = {
  calendar: Calendar.ExpoCalendar;
  event: Calendar.ExpoCalendarEvent;
  start: Date;
  title: string;
  from: Date;
  to: Date;
  markEventDeleted: () => void;
};

export async function withEvent(
  run: (context: EventContext) => Promise<string>,
  recurring = false
) {
  return withCalendar(async (calendar, title) => {
    const start = new Date(Date.now() + 86400000);
    start.setSeconds(0, 0);
    const endDate = new Date(start.getTime() + 3600000);
    const event = await calendar.createEvent({
      title,
      startDate: start,
      endDate,
      ...(recurring
        ? { recurrenceRule: { frequency: Calendar.Frequency.DAILY, occurrence: 2 } }
        : {}),
    });
    const from = new Date(start.getTime() - 3600000);
    const to = new Date(endDate.getTime() + 3600000);
    let eventDeleted = false;
    try {
      return await run({
        calendar,
        event,
        start,
        title,
        from,
        to,
        markEventDeleted: () => {
          eventDeleted = true;
        },
      });
    } finally {
      if (!eventDeleted) {
        try {
          await event.delete();
        } catch {
          // Ignore if already removed before calendar teardown.
        }
      }
    }
  });
}

export const sampleAttendee: Parameters<Calendar.ExpoCalendarEvent['createAttendee']>[0] = {
  name: 'Expo sample',
  email: 'sample@example.invalid',
  role: Calendar.AttendeeRole.ATTENDEE,
  status: Calendar.AttendeeStatus.NONE,
  type: Calendar.AttendeeType.PERSON,
};

export async function withReminder(
  run: (context: {
    calendar: Calendar.ExpoCalendar;
    reminder: Calendar.ExpoCalendarReminder;
    title: string;
  }) => Promise<string>,
  apiName?: string
) {
  if (Platform.OS !== 'ios') {
    const label = apiName ? `（${apiName}）` : '';
    throw new CaseConditionError(
      `该 API${label}为 iOS 平台特有（提醒事项），当前平台（${Platform.OS}）不适用；如需日程管理请使用日历事件接口（ExpoCalendarEvent）。`
    );
  }
  if (!(await Calendar.getRemindersPermissions()).granted) {
    throw new CaseConditionError('请先授予提醒事项权限。');
  }
  return testCalendar(async (calendar, title) => {
    const reminder = await calendar.createReminder({ title });
    return run({ calendar, reminder, title });
  }, Calendar.EntityTypes.REMINDER);
}
