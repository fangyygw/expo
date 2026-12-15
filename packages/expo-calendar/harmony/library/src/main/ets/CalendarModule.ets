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

interface EventInput {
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
  public attendees?: cal.Attendee[];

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
    this.attendees = item.attendee;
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
      const calendars = await this.manager().getAllCalendars();
      const filter = cal.EventFilter.filterByTime(Date.parse(args[0] as string),Date.parse(args[1] as string));
      const output: EventRecord[] = [];
      for (const item of calendars) {
        if (ids?.length && !ids.includes(String(item.id))) continue;
        const events = await item.getEvents(filter);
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
        const existing = await item.getEvents(cal.EventFilter.filterById([Number(old.id)]));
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
    this.methods.set('createEventInCalendarAsync', async (args: Object[]) => {
      const id = await this.manager().editEvent(build(args[0] as EventInput));
      const result: Record<string,Object> = {'id':String(id),'action':id >= 0 ? 'saved' : 'canceled'};
      return result;
    });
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
      const events = await item.getEvents(cal.EventFilter.filterById([Number(id)]));
      if (events.length) return new EventRecord(events[0],item.id);
    }
    throw new ExpoError('ERR_EVENT_NOT_FOUND','Unknown event');
  }
}
