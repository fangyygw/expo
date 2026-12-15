import { deviceInfo } from '@kit.BasicServicesKit';
import { Guest, guest, Alarm, RelativeAlarm, minutesBefore, Rule, recurrence } from './EventFields';
import { calendarManager as cal } from '@kit.CalendarKit';
import { ExpoModule, ExpoError, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { ExpoPermissions, ExpoPermission } from '@expo-rnoh/expo-modules-core';

interface CalendarInput {
  id?: string;
  title?: string;
  name?: string;
  color?: number;
}
class CalendarRecord {
  public id: string;
  public title: string;
  public name: string;
  public type: string;
  public color: string;
  public entityType: string = 'event';
  public allowsModifications: boolean = true;

  constructor(item: cal.Calendar) {
    this.id = String(item.id);
    const account = item.getAccount();
    this.title = account.displayName ?? account.name;
    this.name = account.name;
    this.type = account.type;
    this.color = String(item.getConfig().color ?? '');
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
  title?: string;
  notes?: string;
  location?: string;
  allDay?: boolean;
  startDate?: string;
  endDate?: string;
  timeZone?: string;
}

class EventRecord {
  public id: string;
  public calendarId: string;
  public title: string;
  public notes?: string;
  public location?: string;
  public allDay: boolean;
  public startDate: string;
  public endDate: string;
  public timeZone?: string;
  public attendees: Guest[];
  public alarms: RelativeAlarm[];
  public recurrenceRule?: Rule;

  constructor(item: cal.Event, calendarId: number) {
    this.id = String(item.id);
    this.calendarId = String(calendarId);
    this.title = item.title ?? '';
    this.notes = item.description;
    this.location = item.location?.location;
    this.allDay = item.isAllDay ?? false;
    this.startDate = new Date(item.startTime).toISOString();
    this.endDate = new Date(item.endTime).toISOString();
    this.timeZone = item.timeZone;
    this.attendees = (item.attendee ?? []).map((row: cal.Attendee, i: number) => new Guest(row, this.id, i));
    this.alarms = (item.reminderTime ?? []).map((m: number) => new RelativeAlarm(m));
    if (item.recurrenceRule) this.recurrenceRule = new Rule(item.recurrenceRule);
  }
}

function build(input: EventInput, old?: cal.Event): cal.Event {
  const start = input.startDate ? Date.parse(input.startDate) : old?.startTime ?? Date.now();
  const end = input.endDate ? Date.parse(input.endDate) : old?.endTime ?? start + 3600000;
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) {
    throw new ExpoError('ERR_CALENDAR_DATE','Invalid event dates');
  }
  const event: cal.Event = old ?? {type: cal.EventType.NORMAL, startTime: start, endTime: end};
  event.startTime = start;
  event.endTime = end;
  event.title = input.title ?? event.title;
  event.description = input.notes ?? event.description;
  event.timeZone = input.timeZone ?? event.timeZone;
  event.isAllDay = input.allDay ?? event.isAllDay;
  if (input.location !== undefined) event.location = {location:input.location};
  if (input.alarms !== undefined) event.reminderTime = (input.alarms ?? []).map((a: Alarm) => minutesBefore(a, start));
  if (input.recurrenceRule !== undefined) event.recurrenceRule = input.recurrenceRule ? recurrence(input.recurrenceRule) : undefined;
  if (input.attendees) event.attendee = input.attendees.map((entry: Guest) => guest(entry));
  return event;
}

export class CalendarModule extends ExpoModule {
  public name: string = 'ExpoCalendar';
  private manager(): cal.CalendarManager {
    return cal.getCalendarManager(this.context.ability);
  }

  constructor(context: ExpoModuleContext) {
    super(context);
    const permissions = new ExpoPermissions(context);
    const check = async (): Promise<ExpoPermission> => {
      const read = permissions.check('ohos.permission.READ_CALENDAR');
      return read.granted ? permissions.check('ohos.permission.WRITE_CALENDAR') : read;
    };
    const request = async (): Promise<ExpoPermission> => {
      await permissions.request(['ohos.permission.READ_CALENDAR','ohos.permission.WRITE_CALENDAR']);
      return check();
    };
    this.methods.set('getCalendarPermissionsAsync',check);
    this.methods.set('requestCalendarPermissionsAsync',request);
    this.methods.set('getCalendarPermissions',check);
    this.methods.set('requestCalendarPermissions',request);
    this.methods.set('getDefaultCalendarAsync', async () => new CalendarRecord(await this.manager().getCalendar()));
    this.methods.set('getCalendarsAsync', async () => {
      const calendars = await this.manager().getAllCalendars();
      return calendars.map((item: cal.Calendar) => new CalendarRecord(item));
    });
    this.methods.set('saveCalendarAsync', async (args: Object[]) => {
      const input = args[0] as CalendarInput;
      const title = input.title ?? input.name ?? 'Expo';
      const item = input.id ? await this.calendar(input.id) :
        await this.manager().createCalendar({name:title,displayName:title,type:cal.CalendarType.LOCAL});
      if (input.color !== undefined) item.setConfig({color:input.color});
      return String(item.id);
    });
    this.methods.set('deleteCalendarAsync', async (args: Object[]): Promise<null> => {
      await this.manager().deleteCalendar(await this.calendar(args[0] as string));
      return null;
    });
    this.methods.set('getEventsAsync', async (args: Object[]) => {
      const ids = args[2] as string[];
      const start = Date.parse(args[0] as string);
      const end = Date.parse(args[1] as string);
      if (!Number.isFinite(start) || !Number.isFinite(end) || start > end)
        throw new ExpoError('ERR_CALENDAR_DATE','Invalid calendar date range');
      const calendars = await this.manager().getAllCalendars();
      const filter = cal.EventFilter.filterByTime(start,end);
      const output: EventRecord[] = [];
      for (const item of calendars) {
        if (ids?.length && !ids.includes(String(item.id))) continue;
        const events = await item.getEvents(filter,eventKeys);
        events.forEach((event: cal.Event) => output.push(new EventRecord(event,item.id)));
      }
      return output;
    });
    this.methods.set('getEventByIdAsync', async (args: Object[]) => this.find(args[0] as string));
    this.methods.set('saveEventAsync', async (args: Object[]) => {
      const input = args[0] as EventInput;
      if (input.id) {
        const old = await this.find(input.id);
        const item = await this.calendar(old.calendarId);
        const existing = await item.getEvents(cal.EventFilter.filterById([Number(old.id)]),eventKeys);
        if (!existing.length) throw new ExpoError('ERR_EVENT_NOT_FOUND','Event no longer exists');
        await item.updateEvent(build(input,existing[0]));
        return input.id;
      }
      const item = input.calendarId ? await this.calendar(input.calendarId) : await this.manager().getCalendar();
      return String(await item.addEvent(build(input)));
    });
    this.methods.set('deleteEventAsync', async (args: Object[]): Promise<null> => {
      const input = args[0] as EventInput;
      const old = await this.find(input.id ?? '');
      const calendar = await this.calendar(old.calendarId);
      await calendar.deleteEvent(Number(old.id));
      return null;
    });
    this.methods.set('getAttendeesForEventAsync', async (args: Object[]) => (await this.find(args[0] as string)).attendees);
    this.methods.set('saveAttendeeForEventAsync', (args: Object[]) => {
      const input = args[0] as Guest;
      return this.changeAttendee(input.id, args[1] as string, input);
    });
    this.methods.set('deleteAttendeeAsync', async (args: Object[]): Promise<null> => {
      await this.changeAttendee(args[0] as string);
      return null;
    });
    const edit = async (args: Object[]): Promise<Record<string, string>> => {
      if (deviceInfo.sdkApiVersion < 26) throw new ExpoError('ERR_CALENDAR_EDIT_API', 'Editing in Calendar requires API 26');
      const input = args[0] as EventInput;
      const record = await this.find(input.id ?? '');
      const owner = await this.calendar(record.calendarId);
      await owner.openEventEditPage(Number(record.id));
      const output: Record<string,string> = { 'id':record.id, 'action':'done' };
      return output;
    };
    this.methods.set('editEventInCalendarAsync',edit);
    this.methods.set('openEventInCalendarAsync',edit);
    this.methods.set('createEventInCalendarAsync', async (args: Object[]) => {
      const id = await this.manager().editEvent(build(args[0] as EventInput));
      const result: Record<string,Object> = {'id':String(id),'action':id >= 0 ? 'saved' : 'canceled'};
      return result;
    });
  }

  private async changeAttendee(id?: string, eventId?: string, input?: Guest): Promise<string> {
    const target = eventId ?? id?.split(':')[0] ?? '';
    const record = await this.find(target);
    const owner = await this.calendar(record.calendarId);
    const events = await owner.getEvents(cal.EventFilter.filterById([Number(target)]),eventKeys);
    if (!events.length) throw new ExpoError('ERR_EVENT_NOT_FOUND','Event no longer exists');
    const event = events[0];
    const list = event.attendee ?? [];
    const index = id ? list.findIndex((row: cal.Attendee, i: number) => new Guest(row,target,i).id === id) : list.length;
    if (index < 0 || (!id && !input)) throw new ExpoError('ERR_CALENDAR_ATTENDEE','Attendee no longer exists');
    let result = '';
    if (input) {
      const value = guest(input,list[index]);
      list[index] = value;
      result = new Guest(value,target,index).id;
    } else list.splice(index,1);
    event.attendee = list;
    await owner.updateEvent(event);
    return result;
  }

  private async calendar(id: string): Promise<cal.Calendar> {
    const calendars = await this.manager().getAllCalendars();
    const selected = calendars.find((item: cal.Calendar) => String(item.id) === id);
    if (!selected) throw new ExpoError('ERR_CALENDAR_NOT_FOUND','Unknown calendar');
    return selected;
  }

  private async find(id: string): Promise<EventRecord> {
    const calendars = await this.manager().getAllCalendars();
    for (const item of calendars) {
      const events = await item.getEvents(cal.EventFilter.filterById([Number(id)]),eventKeys);
      if (events.length) return new EventRecord(events[0],item.id);
    }
    throw new ExpoError('ERR_EVENT_NOT_FOUND','Unknown event');
  }
}
