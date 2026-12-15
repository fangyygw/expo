import { calendarManager as cal } from '@kit.CalendarKit';
import { ExpoError } from '@expo-rnoh/expo-modules-core';

export interface Alarm { relativeOffset?: number; absoluteDate?: string; }
export class RelativeAlarm {
  public relativeOffset: number;
  constructor(minutes: number) { this.relativeOffset = -minutes; }
}
export function minutesBefore(alarm: Alarm, start: number): number {
  const minutes = alarm.absoluteDate ? (start - Date.parse(alarm.absoluteDate)) / 60000 : -(alarm.relativeOffset ?? NaN);
  if (!Number.isSafeInteger(minutes)) throw new ExpoError('ERR_CALENDAR_ALARM', 'Expected an alarm in whole minutes');
  return minutes;
}

export interface Weekday { dayOfTheWeek: number; weekNumber?: number; }
const frequencies: string[] = ['yearly', 'monthly', 'weekly', 'daily'];
export class Rule {
  public frequency: string;
  public interval?: number;
  public occurrence?: number;
  public endDate?: string;
  public daysOfTheWeek?: Weekday[];
  public daysOfTheMonth?: number[];
  public daysOfTheYear?: number[];
  public monthsOfTheYear?: number[];
  public weeksOfTheYear?: number[];
  public setPositions?: number[];

  constructor(rule: cal.RecurrenceRule) {
    this.frequency = frequencies[rule.recurrenceFrequency];
    this.interval = rule.interval;
    this.occurrence = rule.count;
    if (rule.expire) this.endDate = new Date(rule.expire).toISOString();
    this.daysOfTheWeek = rule.daysOfWeek?.map((day: number, index: number): Weekday => {
      const item: Weekday = { dayOfTheWeek: day === 7 ? 1 : day + 1, weekNumber: rule.weeksOfMonth?.[index] };
      return item;
    });
    this.daysOfTheMonth = rule.daysOfMonth;
    this.daysOfTheYear = rule.daysOfYear;
    this.monthsOfTheYear = rule.monthsOfYear;
    this.weeksOfTheYear = rule.weeksOfYear;
  }
}
export function recurrence(rule: Rule): cal.RecurrenceRule {
  const frequency = frequencies.indexOf(rule.frequency);
  const end = rule.endDate ? Date.parse(rule.endDate) : undefined;
  if (frequency < 0 || (end !== undefined && !Number.isFinite(end)) ||
    (rule.interval !== undefined && (!Number.isSafeInteger(rule.interval) || rule.interval < 1)) ||
    (rule.occurrence !== undefined && (!Number.isSafeInteger(rule.occurrence) || rule.occurrence < 1)) ||
    (rule.occurrence !== undefined && end !== undefined) || rule.setPositions?.length) {
    throw new ExpoError('ERR_CALENDAR_RECURRENCE', 'Invalid or unrepresentable recurrence rule');
  }
  const weekdays = rule.daysOfTheWeek;
  const numbered = weekdays?.some((d: Weekday) => d.weekNumber !== undefined);
  if (weekdays?.some((d: Weekday) => !Number.isInteger(d.dayOfTheWeek) || d.dayOfTheWeek < 1 || d.dayOfTheWeek > 7 ||
    (numbered && (!d.weekNumber || !Number.isInteger(d.weekNumber) || Math.abs(d.weekNumber) > 5)))) {
    throw new ExpoError('ERR_CALENDAR_RECURRENCE', 'Invalid weekday');
  }
  const result: cal.RecurrenceRule = {
    recurrenceFrequency: frequency as cal.RecurrenceFrequency, interval: rule.interval, count: rule.occurrence,
    expire: end, daysOfWeek: weekdays?.map((d: Weekday) => d.dayOfTheWeek === 1 ? 7 : d.dayOfTheWeek - 1),
    weeksOfMonth: numbered ? weekdays?.map((d: Weekday) => d.weekNumber ?? 0) : undefined,
    daysOfMonth: rule.daysOfTheMonth, monthsOfYear: rule.monthsOfTheYear,
    weeksOfYear: rule.weeksOfTheYear, daysOfYear: rule.daysOfTheYear
  };
  return result;
}

const statuses: string[] = ['unknown', 'tentative', 'accepted', 'declined', 'pending'];
const types: string[] = ['unknown', 'required', 'optional', 'resource'];
export class Guest {
  public id: string;
  public email: string;
  public name: string;
  public role: string;
  public type: string;
  public status: string;
  constructor(row: cal.Attendee, event: string, index: number) {
    this.id = event + ':' + index + ':' + encodeURIComponent(row.email);
    this.email = row.email;
    this.name = row.name;
    this.role = row.role === cal.AttendeeRole.ORGANIZER ? 'organizer' : 'attendee';
    this.type = types[row.type ?? 0] ?? 'unknown';
    this.status = statuses[row.status ?? 0] ?? 'unknown';
  }
}
export function guest(row: Guest, previous?: cal.Attendee): cal.Attendee {
  const email = (row.email ?? previous?.email ?? '').trim();
  if (!email) throw new ExpoError('ERR_CALENDAR_ATTENDEE', 'Missing attendee email');
  const role = row.role === undefined ? previous?.role :
    (row.role === 'organizer' ? cal.AttendeeRole.ORGANIZER : cal.AttendeeRole.PARTICIPANT);
  const type = types.indexOf(row.type);
  const status = statuses.indexOf(row.status);
  const result: cal.Attendee = {
    email: email, name: row.name ?? previous?.name ?? email, role: role,
    type: type > 0 ? type as cal.AttendeeType : previous?.type,
    status: status >= 0 ? status as cal.AttendeeStatus : previous?.status
  };
  return result;
}
