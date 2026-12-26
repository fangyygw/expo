import { deviceInfo } from '@kit.BasicServicesKit';
import { Guest, guest, Alarm, RelativeAlarm, minutesBefore, Rule, recurrence } from './EventFields';
import { calendarManager as cal } from '@kit.CalendarKit';
import {
  AsyncFunction,
  ExpoError,
  ExpoPermission,
  ExpoPermissions,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

interface CalendarInput {
  id?: string;
  title?: string;
  name?: string;
  color?: number | string;
}

interface DialogEventResultRecord {
  id: string | null;
  action: string;
}

class CalendarSource {
  public name: string;
  public type: string;
  public isLocalAccount: boolean;

  constructor(name: string, type: string) {
    this.name = name;
    this.type = type;
    this.isLocalAccount = type === cal.CalendarType.LOCAL;
  }
}

function formatColor(raw?: number | string): string {
  if (raw === undefined) {
    return '';
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim().toLowerCase();
    if (trimmed.length === 9 && trimmed.startsWith('#ff')) {
      return '#' + trimmed.slice(3);
    }
    return trimmed;
  }
  const rgb = ((raw >>> 0) & 0xffffff).toString(16).padStart(6, '0');
  return '#' + rgb;
}

function normalizeColor(raw: number | string): number | string {
  if (typeof raw === 'string') {
    return raw;
  }
  return raw >>> 0;
}

class CalendarRecord {
  public id: string;
  public title: string;
  public name: string;
  public type: string;
  public color: string;
  public entityType: string = 'event';
  public allowsModifications: boolean = true;
  public allowedAvailabilities: string[] = [];
  public source: CalendarSource;

  constructor(item: cal.Calendar) {
    this.id = String(item.id);
    const account = item.getAccount();
    this.title = account.displayName ?? account.name;
    this.name = account.name;
    this.type = account.type;
    this.color = formatColor(item.getConfig().color);
    this.source = new CalendarSource(account.name, account.type);
  }
}

const eventKeys: (keyof cal.Event)[] = ['id', 'type', 'title', 'startTime', 'endTime', 'isAllDay',
  'description', 'timeZone', 'location', 'service', 'attendee', 'reminderTime', 'recurrenceRule', 'identifier'];

interface EventInput {
  recurrenceRule?: Rule | null;
  alarms?: Alarm[] | null;
  attendees?: Guest[];
  id?: string;
  calendarId?: string;
  title?: string | null;
  notes?: string | null;
  location?: string | null;
  allDay?: boolean;
  startDate?: string;
  endDate?: string;
  timeZone?: string | null;
}

class EventRecord {
  public id: string;
  public calendarId: string;
  public title: string;
  public notes: string;
  public location: string | null;
  public allDay: boolean;
  public startDate: string;
  public endDate: string;
  public timeZone?: string;
  public availability: string = 'busy';
  public status: string = 'none';
  public attendees: Guest[];
  public alarms: RelativeAlarm[];
  public recurrenceRule: Rule | null = null;

  constructor(item: cal.Event, calendarId: number) {
    this.id = String(item.id);
    this.calendarId = String(calendarId);
    this.title = item.title ?? '';
    this.notes = item.description ?? '';
    this.location = item.location?.location ?? null;
    this.allDay = item.isAllDay ?? false;
    this.startDate = new Date(item.startTime).toISOString();
    this.endDate = new Date(item.endTime).toISOString();
    this.timeZone = item.timeZone;
    this.attendees = (item.attendee ?? []).map((row: cal.Attendee, i: number) => new Guest(row, this.id, i));
    this.alarms = (item.reminderTime ?? []).map((m: number) => new RelativeAlarm(m));
    if (item.recurrenceRule) {
      this.recurrenceRule = new Rule(item.recurrenceRule);
    }
  }
}

function build(input: EventInput, old?: cal.Event): cal.Event {
  const start = input.startDate ? Date.parse(input.startDate) : old?.startTime ?? Date.now();
  const end = input.endDate ? Date.parse(input.endDate) : old?.endTime ?? start + 3600000;
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) {
    throw new ExpoError('ERR_CALENDAR_DATE', 'Invalid event dates');
  }
  const event: cal.Event = old ?? { type: cal.EventType.NORMAL, startTime: start, endTime: end };
  event.startTime = start;
  event.endTime = end;
  if (input.title === null) {
    event.title = '';
  } else if (input.title !== undefined) {
    event.title = input.title;
  }
  if (input.notes === null) {
    event.description = '';
  } else if (input.notes !== undefined) {
    event.description = input.notes;
  }
  if (input.timeZone === null) {
    event.timeZone = undefined;
  } else if (input.timeZone !== undefined) {
    event.timeZone = input.timeZone;
  }
  if (input.allDay !== undefined) {
    event.isAllDay = input.allDay;
  }
  if (input.location === null) {
    event.location = undefined;
  } else if (input.location !== undefined) {
    event.location = { location: input.location };
  }
  if (input.alarms !== undefined) {
    event.reminderTime = (input.alarms ?? []).map((a: Alarm) => minutesBefore(a, start));
  }
  if (input.recurrenceRule !== undefined) {
    event.recurrenceRule = input.recurrenceRule ? recurrence(input.recurrenceRule) : undefined;
  }
  if (input.attendees) {
    event.attendee = input.attendees.map((entry: Guest) => guest(entry));
  }
  return event;
}

export class CalendarModule extends Module {
  protected moduleName(): string {
    return 'ExpoCalendar';
  }

  private manager(): cal.CalendarManager {
    return cal.getCalendarManager(this.context.ability);
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name(this.moduleName());
      const permissions = new ExpoPermissions(this.appContext);
      const check = async (): Promise<ExpoPermission> => {
        const read = permissions.check('ohos.permission.READ_CALENDAR');
        return read.granted ? permissions.check('ohos.permission.WRITE_CALENDAR') : read;
      };
      const request = async (): Promise<ExpoPermission> => {
        await permissions.request(['ohos.permission.READ_CALENDAR', 'ohos.permission.WRITE_CALENDAR']);
        return check();
      };
      AsyncFunction('getCalendarPermissionsAsync', check);
      AsyncFunction('requestCalendarPermissionsAsync', request);
      AsyncFunction('getCalendarPermissions', check);
      AsyncFunction('requestCalendarPermissions', request);
      AsyncFunction('getDefaultCalendarAsync', async () => new CalendarRecord(await this.manager().getCalendar()));
      AsyncFunction('getCalendarsAsync', async () => {
        const calendars = await this.manager().getAllCalendars();
        return calendars.map((item: cal.Calendar) => new CalendarRecord(item));
      });
      AsyncFunction('saveCalendarAsync', async (args: Object[]) => {
        const input = (args[0] ?? {}) as CalendarInput;
        if (input.id) {
          const item = await this.calendar(input.id);
          const current = new CalendarRecord(item);
          const requestedTitle = input.title ?? input.name;
          if (requestedTitle !== undefined && requestedTitle !== current.title) {
            throw new ExpoError(
              'ERR_CALENDAR_UNSUPPORTED',
              'HarmonyOS CalendarKit does not support renaming an existing calendar; only calendar color can be updated.'
            );
          }
          if (input.color !== undefined) {
            await item.setConfig({ color: normalizeColor(input.color) });
          }
          return String(item.id);
        }
        const title = input.title ?? input.name ?? 'Expo';
        const item = await this.manager().createCalendar({
          name: title,
          displayName: title,
          type: cal.CalendarType.LOCAL,
        });
        if (input.color !== undefined) {
          await item.setConfig({ color: normalizeColor(input.color) });
        }
        return String(item.id);
      });
      AsyncFunction('deleteCalendarAsync', async (args: Object[]): Promise<null> => {
        await this.manager().deleteCalendar(await this.calendar(args[0] as string));
        return null;
      });
      AsyncFunction('getEventsAsync', async (args: Object[]) => {
        const ids = args[2] as string[] | undefined;
        const start = Date.parse(args[0] as string);
        const end = Date.parse(args[1] as string);
        if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) {
          throw new ExpoError('ERR_CALENDAR_DATE', 'Invalid calendar date range');
        }
        if (ids !== undefined && ids.length === 0) {
          return [] as EventRecord[];
        }
        const calendars = await this.manager().getAllCalendars();
        const filter = cal.EventFilter.filterByTime(start, end);
        const output: EventRecord[] = [];
        for (const item of calendars) {
          if (ids && !ids.includes(String(item.id))) {
            continue;
          }
          const events = await item.getEvents(filter, eventKeys);
          events.forEach((event: cal.Event) => output.push(new EventRecord(event, item.id)));
        }
        return output;
      });
      AsyncFunction('getEventByIdAsync', async (args: Object[]) => this.find(args[0] as string));
      AsyncFunction('saveEventAsync', async (args: Object[]) => {
        const input = (args[0] ?? {}) as EventInput;
        if (input.id) {
          const old = await this.find(input.id);
          const item = await this.calendar(old.calendarId);
          const existing = await item.getEvents(cal.EventFilter.filterById([Number(old.id)]), eventKeys);
          if (!existing.length) {
            throw new ExpoError('ERR_EVENT_NOT_FOUND', 'Event no longer exists');
          }
          await item.updateEvent(build(input, existing[0]));
          return input.id;
        }
        const item = input.calendarId ? await this.calendar(input.calendarId) : await this.manager().getCalendar();
        return String(await item.addEvent(build(input)));
      });
      AsyncFunction('deleteEventAsync', async (args: Object[]): Promise<null> => {
        const input = (args[0] ?? {}) as EventInput;
        const old = await this.find(input.id ?? '');
        const calendar = await this.calendar(old.calendarId);
        await calendar.deleteEvent(Number(old.id));
        return null;
      });
      AsyncFunction('getAttendeesForEventAsync', async (args: Object[]) => (await this.find(args[0] as string)).attendees);
      AsyncFunction('saveAttendeeForEventAsync', (args: Object[]) => {
        const input = args[0] as Guest;
        return this.changeAttendee(input.id, args[1] as string, input);
      });
      AsyncFunction('deleteAttendeeAsync', async (args: Object[]): Promise<null> => {
        await this.changeAttendee(args[0] as string);
        return null;
      });
      const edit = async (args: Object[]): Promise<DialogEventResultRecord> => {
        if (deviceInfo.sdkApiVersion < 26) {
          throw new ExpoError('ERR_CALENDAR_EDIT_API', 'Editing in Calendar requires API 26');
        }
        const input = (args[0] ?? {}) as EventInput;
        const record = await this.find(input.id ?? '');
        const owner = await this.calendar(record.calendarId);
        await owner.openEventEditPage(Number(record.id));
        const output: DialogEventResultRecord = { id: record.id, action: 'done' };
        return output;
      };
      AsyncFunction('editEventInCalendarAsync', edit);
      AsyncFunction('openEventInCalendarAsync', edit);
      AsyncFunction('createEventInCalendarAsync', async (args: Object[]) => {
        const input = (args[0] ?? {}) as EventInput;
        const event = build(input);
        // HarmonyOS CalendarManager.editEvent rejects these fields when creating via system sheet.
        event.id = undefined;
        event.timeZone = undefined;
        event.attendee = undefined;
        event.identifier = undefined;
        event.service = undefined;
        event.isLunar = undefined;
        event.instanceStartTime = undefined;
        event.instanceEndTime = undefined;
        const id = await this.manager().editEvent(event);
        const saved = typeof id === 'number' && id > 0;
        const result: DialogEventResultRecord = {
          id: saved ? String(id) : null,
          action: saved ? 'saved' : 'canceled',
        };
        return result;
      });
    });
  }

  private async changeAttendee(id?: string, eventId?: string, input?: Guest): Promise<string> {
    const target = eventId ?? id?.split(':')[0] ?? '';
    const record = await this.find(target);
    const owner = await this.calendar(record.calendarId);
    const events = await owner.getEvents(cal.EventFilter.filterById([Number(target)]), eventKeys);
    if (!events.length) {
      throw new ExpoError('ERR_EVENT_NOT_FOUND', 'Event no longer exists');
    }
    const event = events[0];
    const list = event.attendee ?? [];
    const index = id ? list.findIndex((row: cal.Attendee, i: number) => new Guest(row, target, i).id === id) : list.length;
    if (index < 0 || (!id && !input)) {
      throw new ExpoError('ERR_CALENDAR_ATTENDEE', 'Attendee no longer exists');
    }
    let result = '';
    if (input) {
      const value = guest(input, list[index]);
      list[index] = value;
      result = new Guest(value, target, index).id;
    } else {
      list.splice(index, 1);
    }
    event.attendee = list;
    await owner.updateEvent(event);
    return result;
  }

  private async calendar(id: string): Promise<cal.Calendar> {
    const calendars = await this.manager().getAllCalendars();
    const selected = calendars.find((item: cal.Calendar) => String(item.id) === id);
    if (!selected) {
      throw new ExpoError('ERR_CALENDAR_NOT_FOUND', 'Unknown calendar');
    }
    return selected;
  }

  private async find(id: string): Promise<EventRecord> {
    const numericId = Number(id);
    if (!id || !Number.isSafeInteger(numericId) || numericId <= 0) {
      throw new ExpoError('ERR_EVENT_NOT_FOUND', 'Unknown event');
    }
    const calendars = await this.manager().getAllCalendars();
    for (const item of calendars) {
      const events = await item.getEvents(cal.EventFilter.filterById([numericId]), eventKeys);
      if (events.length) {
        return new EventRecord(events[0], item.id);
      }
    }
    throw new ExpoError('ERR_EVENT_NOT_FOUND', 'Unknown event');
  }
}
