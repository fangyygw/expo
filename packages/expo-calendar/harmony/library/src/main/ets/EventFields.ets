import { calendarManager as cal } from '@kit.CalendarKit';
import { ExpoError } from '@expo-rnoh/expo-modules-core';

export interface Alarm { relativeOffset?: number; absoluteDate?: string; }
export class RelativeAlarm {
  public relativeOffset: number;
  constructor(minutes: number) { this.relativeOffset = minutes === 0 ? 0 : -minutes; }
}
export function minutesBefore(alarm: Alarm, start: number): number {
  const minutes = alarm.absoluteDate
    ? Math.round((start - Date.parse(alarm.absoluteDate)) / 60000)
    : -(alarm.relativeOffset ?? NaN);
  if (!Number.isSafeInteger(minutes)) throw new ExpoError('ERR_CALENDAR_ALARM', 'Expected an alarm in whole minutes');
  return minutes === 0 ? 0 : minutes;
}

export interface Weekday { dayOfTheWeek: number; weekNumber?: number; }
const frequencies: string[] = ['yearly', 'monthly', 'weekly', 'daily'];

function toNumbers(values?: ArrayLike<number>): number[] {
  if (!values || values.length === 0) {
    return [];
  }
  const out: number[] = [];
  for (let i = 0; i < values.length; i++) {
    out.push(Number(values[i]));
  }
  return out;
}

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
    this.frequency = frequencies[rule.recurrenceFrequency] ?? 'daily';
    this.interval = rule.interval !== undefined && rule.interval > 0 ? rule.interval : undefined;
    this.occurrence = rule.count !== undefined && rule.count > 0 ? rule.count : undefined;
    if (rule.expire) this.endDate = new Date(rule.expire).toISOString();
    const days = toNumbers(rule.daysOfWeek);
    const weeks = toNumbers(rule.weeksOfMonth);
    if (days.length > 0) {
      const mapped: Weekday[] = [];
      for (let i = 0; i < days.length; i++) {
        const day = days[i];
        const item: Weekday = { dayOfTheWeek: day === 7 ? 1 : day + 1 };
        const weekNum = i < weeks.length ? weeks[i] : undefined;
        if (weekNum !== undefined && weekNum !== 0) {
          item.weekNumber = weekNum;
        }
        mapped.push(item);
      }
      this.daysOfTheWeek = mapped;
    }
    const dom = toNumbers(rule.daysOfMonth);
    if (dom.length > 0) this.daysOfTheMonth = dom;
    const doy = toNumbers(rule.daysOfYear);
    if (doy.length > 0) this.daysOfTheYear = doy;
    const moy = toNumbers(rule.monthsOfYear);
    if (moy.length > 0) this.monthsOfTheYear = moy;
    const woy = toNumbers(rule.weeksOfYear);
    if (woy.length > 0) this.weeksOfTheYear = woy;
  }
}
export function recurrence(rule: Rule): cal.RecurrenceRule {
  const frequency = frequencies.indexOf(rule.frequency);
  const rawEnd = rule.endDate as Object | undefined;
  const end = rawEnd === undefined || rawEnd === null
    ? undefined
    : (typeof rawEnd === 'number' ? rawEnd : Date.parse(String(rawEnd)));
  if (frequency < 0 || (end !== undefined && !Number.isFinite(end)) ||
    (rule.interval !== undefined && (!Number.isSafeInteger(rule.interval) || rule.interval < 1)) ||
    (rule.occurrence !== undefined && (!Number.isSafeInteger(rule.occurrence) || rule.occurrence < 1)) ||
    rule.setPositions?.length) {
    throw new ExpoError('ERR_CALENDAR_RECURRENCE', 'Invalid or unrepresentable recurrence rule');
  }
  const weekdays = rule.daysOfTheWeek;
  const numbered = weekdays?.some((d: Weekday) => d.weekNumber !== undefined);
  if (weekdays?.some((d: Weekday) => !Number.isInteger(d.dayOfTheWeek) || d.dayOfTheWeek < 1 || d.dayOfTheWeek > 7 ||
    (numbered && (d.weekNumber === undefined || !Number.isInteger(d.weekNumber) || d.weekNumber < 1 || d.weekNumber > 5)))) {
    throw new ExpoError('ERR_CALENDAR_RECURRENCE', 'Invalid weekday');
  }
  const result: cal.RecurrenceRule = {
    recurrenceFrequency: frequency as cal.RecurrenceFrequency
  };
  if (rule.interval !== undefined) result.interval = rule.interval;
  // Honor endDate over occurrence when both are supplied (matching CalendarKit precedence).
  if (end !== undefined) {
    result.expire = end;
  } else if (rule.occurrence !== undefined) {
    result.count = rule.occurrence;
  }
  if (weekdays && weekdays.length > 0) {
    result.daysOfWeek = weekdays.map((d: Weekday) => d.dayOfTheWeek === 1 ? 7 : d.dayOfTheWeek - 1);
    if (numbered) {
      result.weeksOfMonth = weekdays.map((d: Weekday) => d.weekNumber ?? 0);
    }
  }
  if (rule.daysOfTheMonth && rule.daysOfTheMonth.length > 0) result.daysOfMonth = rule.daysOfTheMonth;
  if (rule.monthsOfTheYear && rule.monthsOfTheYear.length > 0) result.monthsOfYear = rule.monthsOfTheYear;
  if (rule.weeksOfTheYear && rule.weeksOfTheYear.length > 0) result.weeksOfYear = rule.weeksOfTheYear;
  if (rule.daysOfTheYear && rule.daysOfTheYear.length > 0) result.daysOfYear = rule.daysOfTheYear;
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
