import { calendarManager as cal } from '@kit.CalendarKit';
import {
  AsyncFunction,
  Class,
  Constructor,
  ExpoError,
  Function,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  Property,
  SharedObject,
} from '@expo-rnoh/expo-modules-core';
import {
  CalendarInput,
  CalendarModule,
  CalendarRecord,
  EventInput,
  EventRecord,
  parseCalendarTimestamp,
} from './CalendarModule';
import { Alarm, Guest, Rule } from './EventFields';

interface RawEventInput {
  recurrenceRule?: Rule | null;
  alarms?: Alarm[] | null;
  attendees?: Guest[];
  id?: string;
  calendarId?: string;
  title?: string | null;
  notes?: string | null;
  location?: string | null;
  allDay?: boolean;
  startDate?: Object | null;
  endDate?: Object | null;
  timeZone?: string | null;
}

function toIsoDateString(raw: Object | null | undefined): string | undefined {
  if (raw === undefined || raw === null) {
    return undefined;
  }
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? new Date(raw).toISOString() : String(raw);
  }
  return String(raw);
}

function normalizeEventInput(raw: Object | undefined, nullableFields?: string[]): EventInput {
  const src = (raw ?? {}) as RawEventInput;
  const out: EventInput = {};
  if (src.id !== undefined) {
    out.id = src.id;
  }
  if (src.calendarId !== undefined) {
    out.calendarId = src.calendarId;
  }
  if (src.title !== undefined) {
    out.title = src.title;
  }
  if (src.notes !== undefined) {
    out.notes = src.notes;
  }
  if (src.location !== undefined) {
    out.location = src.location;
  }
  if (src.allDay !== undefined) {
    out.allDay = src.allDay;
  }
  if (src.timeZone !== undefined) {
    out.timeZone = src.timeZone;
  }
  if (src.startDate !== undefined) {
    out.startDate = toIsoDateString(src.startDate);
  }
  if (src.endDate !== undefined) {
    out.endDate = toIsoDateString(src.endDate);
  }
  if (src.alarms !== undefined) {
    out.alarms = src.alarms;
  }
  if (src.recurrenceRule !== undefined) {
    out.recurrenceRule = src.recurrenceRule;
  }
  if (src.attendees !== undefined) {
    out.attendees = src.attendees;
  }
  if (nullableFields !== undefined) {
    for (let i = 0; i < nullableFields.length; i++) {
      const key = nullableFields[i];
      if (key === 'title') {
        out.title = null;
      } else if (key === 'notes') {
        out.notes = null;
      } else if (key === 'location') {
        out.location = null;
      } else if (key === 'timeZone') {
        out.timeZone = null;
      } else if (key === 'alarms') {
        out.alarms = null;
      } else if (key === 'recurrenceRule') {
        out.recurrenceRule = null;
      }
    }
  }
  return out;
}

interface GuestInput {
  id?: string;
  email?: string;
  name?: string;
  role?: string;
  type?: string;
  status?: string;
}

function buildGuestFromInput(raw: Object | undefined, existing?: Guest): Guest {
  const input = (raw !== undefined && raw !== null ? raw : {}) as GuestInput;
  const attendee: cal.Attendee = {
    email: input.email ?? existing?.email ?? '',
    name: input.name ?? existing?.name ?? '',
  };
  const created = new Guest(attendee, '', 0);
  created.id = input.id ?? existing?.id ?? '';
  created.role = input.role ?? existing?.role ?? 'attendee';
  created.type = input.type ?? existing?.type ?? 'unknown';
  created.status = input.status ?? existing?.status ?? 'unknown';
  return created;
}

function copyCalendarInput(raw: Object | undefined, id: string): CalendarInput {
  const src = (raw ?? {}) as CalendarInput;
  const out: CalendarInput = { id: id };
  if (src.title !== undefined) {
    out.title = src.title;
  }
  if (src.name !== undefined) {
    out.name = src.name;
  }
  if (src.color !== undefined) {
    out.color = src.color;
  }
  return out;
}

export class ExpoCalendarObject extends SharedObject {
  public data: CalendarRecord;

  constructor(data: CalendarRecord) {
    super();
    this.__expo_module_name__ = 'CalendarNext';
    this.__expo_class_name__ = 'ExpoCalendar';
    this.data = data;
  }
}

export class ExpoCalendarEventObject extends SharedObject {
  public data: EventRecord;

  constructor(data: EventRecord) {
    super();
    this.__expo_module_name__ = 'CalendarNext';
    this.__expo_class_name__ = 'ExpoCalendarEvent';
    this.data = data;
  }
}

export class ExpoCalendarAttendeeObject extends SharedObject {
  public data: Guest;

  constructor(data: Guest) {
    super();
    this.__expo_module_name__ = 'CalendarNext';
    this.__expo_class_name__ = 'ExpoCalendarAttendee';
    this.data = data;
  }
}

export class ExpoCalendarReminderObject extends SharedObject {
  constructor() {
    super();
    this.__expo_module_name__ = 'CalendarNext';
    this.__expo_class_name__ = 'ExpoCalendarReminder';
  }
}

export class CalendarNextModule extends CalendarModule {
  protected override moduleName(): string {
    return 'CalendarNext';
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name(this.moduleName());

      AsyncFunction('getCalendarPermissions', async () => this.checkCalendarPermissions());
      AsyncFunction('requestCalendarPermissions', async () => this.requestCalendarPermissions());

      AsyncFunction('getCalendars', async (args: Object[]) => {
        const entityType = args.length > 0 && args[0] !== undefined && args[0] !== null
          ? String(args[0])
          : '';
        if (entityType === 'reminder') {
          throw new ExpoError('ERR_UNAVAILABLE', 'Reminders are only available on iOS');
        }
        const rows = await this.listCalendarRecords();
        return rows.map((row: CalendarRecord) => new ExpoCalendarObject(row));
      });

      AsyncFunction('getCalendarById', async (args: Object[]) => {
        const id = args[0] as string;
        const row = await this.getCalendarRecordById(id);
        return new ExpoCalendarObject(row);
      });

      AsyncFunction('createCalendar', async (args: Object[]) => {
        const input = (args[0] ?? {}) as CalendarInput;
        const id = await this.saveCalendarRecord(input);
        const row = await this.getCalendarRecordById(id);
        return new ExpoCalendarObject(row);
      });

      AsyncFunction('listEvents', async (args: Object[]) => {
        const ids = Array.isArray(args[0]) ? args[0] as string[] : [];
        const rows = await this.listEventRecords(args[1], args[2], ids);
        return rows.map((row: EventRecord) => new ExpoCalendarEventObject(row));
      });

      AsyncFunction('getEventById', async (args: Object[]) => {
        const row = await this.getEventRecordById(args[0] as string);
        return new ExpoCalendarEventObject(row);
      });

      Class('ExpoCalendar', () => {
        Constructor((args: Object[]): Object => {
          if (args.length === 0 || args[0] === undefined || args[0] === null) {
            return new ExpoCalendarObject(new CalendarRecord(undefined, ''));
          }
          if (typeof args[0] === 'string') {
            return new ExpoCalendarObject(new CalendarRecord(undefined, args[0] as string));
          }
          const rec = args[0] as CalendarRecord;
          const fallback = new CalendarRecord(undefined, rec.id ?? '');
          if (rec.title !== undefined) {
            fallback.title = rec.title;
          }
          if (rec.name !== undefined) {
            fallback.name = rec.name;
          }
          if (rec.type !== undefined) {
            fallback.type = rec.type;
          }
          if (rec.color !== undefined) {
            fallback.color = rec.color;
          }
          return new ExpoCalendarObject(fallback);
        });

        Property('id', (args: Object[]) => (args[0] as ExpoCalendarObject).data.id);
        Property('title', (args: Object[]) => (args[0] as ExpoCalendarObject).data.title);
        Property('name', (args: Object[]) => (args[0] as ExpoCalendarObject).data.name);
        Property('type', (args: Object[]) => (args[0] as ExpoCalendarObject).data.type);
        Property('color', (args: Object[]) => (args[0] as ExpoCalendarObject).data.color);
        Property('entityType', (args: Object[]) => (args[0] as ExpoCalendarObject).data.entityType);
        Property(
          'allowsModifications',
          (args: Object[]) => (args[0] as ExpoCalendarObject).data.allowsModifications
        );
        Property(
          'allowedAvailabilities',
          (args: Object[]) => (args[0] as ExpoCalendarObject).data.allowedAvailabilities
        );
        Property('source', (args: Object[]) => (args[0] as ExpoCalendarObject).data.source);

        AsyncFunction('createEvent', async (args: Object[]) => {
          const self = args[0] as ExpoCalendarObject;
          const input = normalizeEventInput(args.length > 1 ? args[1] : undefined);
          input.calendarId = self.data.id;
          const id = await this.saveEventRecord(input);
          const created = await this.getEventRecordById(id);
          return new ExpoCalendarEventObject(created);
        });

        AsyncFunction('listEvents', async (args: Object[]) => {
          const self = args[0] as ExpoCalendarObject;
          const rows = await this.listEventRecords(args[1], args[2], [self.data.id]);
          return rows.map((row: EventRecord) => new ExpoCalendarEventObject(row));
        });

        AsyncFunction('update', async (args: Object[]): Promise<null> => {
          const self = args[0] as ExpoCalendarObject;
          const input = copyCalendarInput(args.length > 1 ? args[1] : undefined, self.data.id);
          await this.saveCalendarRecord(input);
          self.data = await this.getCalendarRecordById(self.data.id);
          return null;
        });

        AsyncFunction('delete', async (args: Object[]): Promise<null> => {
          const self = args[0] as ExpoCalendarObject;
          await this.deleteCalendarById(self.data.id);
          return null;
        });

        AsyncFunction('addEventWithForm', async (args: Object[]) => {
          const input = normalizeEventInput(args.length > 1 ? args[1] : undefined);
          return this.createEventDialog(input);
        });
      });

      Class('ExpoCalendarEvent', () => {
        Constructor((args: Object[]): Object => {
          if (args.length === 0 || args[0] === undefined || args[0] === null) {
            return new ExpoCalendarEventObject(new EventRecord(undefined, 0, ''));
          }
          if (typeof args[0] === 'string') {
            return new ExpoCalendarEventObject(new EventRecord(undefined, 0, args[0] as string));
          }
          const rec = args[0] as EventRecord;
          const fallback = new EventRecord(undefined, Number(rec.calendarId || '0'), rec.id ?? '');
          fallback.calendarId = rec.calendarId ?? '';
          fallback.title = rec.title ?? '';
          fallback.notes = rec.notes ?? '';
          fallback.location = rec.location ?? null;
          fallback.allDay = rec.allDay ?? false;
          fallback.startDate = rec.startDate ?? '';
          fallback.endDate = rec.endDate ?? '';
          fallback.timeZone = rec.timeZone;
          fallback.attendees = rec.attendees ?? [];
          fallback.alarms = rec.alarms ?? [];
          fallback.recurrenceRule = rec.recurrenceRule ?? null;
          return new ExpoCalendarEventObject(fallback);
        });

        Property('id', (args: Object[]) => (args[0] as ExpoCalendarEventObject).data.id);
        Property('calendarId', (args: Object[]) => (args[0] as ExpoCalendarEventObject).data.calendarId);
        Property('title', (args: Object[]) => (args[0] as ExpoCalendarEventObject).data.title);
        Property('notes', (args: Object[]) => (args[0] as ExpoCalendarEventObject).data.notes);
        Property('location', (args: Object[]) => (args[0] as ExpoCalendarEventObject).data.location);
        Property('allDay', (args: Object[]) => (args[0] as ExpoCalendarEventObject).data.allDay);
        Property('startDate', (args: Object[]) => (args[0] as ExpoCalendarEventObject).data.startDate);
        Property('endDate', (args: Object[]) => (args[0] as ExpoCalendarEventObject).data.endDate);
        Property('timeZone', (args: Object[]) => (args[0] as ExpoCalendarEventObject).data.timeZone ?? null);
        Property('availability', (args: Object[]) => (args[0] as ExpoCalendarEventObject).data.availability);
        Property('status', (args: Object[]) => (args[0] as ExpoCalendarEventObject).data.status);
        Property('attendees', (args: Object[]) => (args[0] as ExpoCalendarEventObject).data.attendees);
        Property('alarms', (args: Object[]) => (args[0] as ExpoCalendarEventObject).data.alarms);
        Property(
          'recurrenceRule',
          (args: Object[]) => (args[0] as ExpoCalendarEventObject).data.recurrenceRule
        );

        Function('getOccurrenceSync', (): Object => {
          throw new ExpoError(
            'ERR_UNAVAILABLE',
            'ExpoCalendarEvent.getOccurrenceSync requires recurring occurrence query'
          );
        });

        AsyncFunction('getAttendees', async (args: Object[]) => {
          const self = args[0] as ExpoCalendarEventObject;
          const rows = await this.listAttendeesForEvent(self.data.id);
          self.data.attendees = rows;
          return rows.map((row: Guest) => new ExpoCalendarAttendeeObject(row));
        });

        AsyncFunction('createAttendee', async (args: Object[]) => {
          const self = args[0] as ExpoCalendarEventObject;
          const input = buildGuestFromInput(args.length > 1 ? args[1] : undefined);
          const id = await this.saveAttendeeRecord(input, self.data.id);
          input.id = id;
          const rows = await this.listAttendeesForEvent(self.data.id);
          self.data.attendees = rows;
          const matched = rows.find((item: Guest) => item.id === id);
          return new ExpoCalendarAttendeeObject(matched ?? input);
        });

        AsyncFunction('editInCalendar', async (args: Object[]) => {
          const self = args[0] as ExpoCalendarEventObject;
          const input: EventInput = { id: self.data.id };
          return this.openOrEditEvent(input);
        });

        AsyncFunction('openInCalendar', async (args: Object[]) => {
          const self = args[0] as ExpoCalendarEventObject;
          const input: EventInput = { id: self.data.id };
          return this.openOrEditEvent(input);
        });

        AsyncFunction('update', async (args: Object[]): Promise<null> => {
          const self = args[0] as ExpoCalendarEventObject;
          const nullableFields = args.length > 2 && Array.isArray(args[2]) ? args[2] as string[] : undefined;
          const input = normalizeEventInput(args.length > 1 ? args[1] : undefined, nullableFields);
          input.id = self.data.id;
          input.calendarId = self.data.calendarId;
          await this.saveEventRecord(input);
          self.data = await this.getEventRecordById(self.data.id);
          return null;
        });

        AsyncFunction('delete', async (args: Object[]): Promise<null> => {
          const self = args[0] as ExpoCalendarEventObject;
          await this.deleteEventById(self.data.id);
          return null;
        });
      });

      Class('ExpoCalendarAttendee', () => {
        Constructor((args: Object[]): Object => {
          const data = buildGuestFromInput(args.length > 0 ? args[0] : undefined);
          return new ExpoCalendarAttendeeObject(data);
        });

        Property('id', (args: Object[]) => (args[0] as ExpoCalendarAttendeeObject).data.id);
        Property('email', (args: Object[]) => (args[0] as ExpoCalendarAttendeeObject).data.email);
        Property('name', (args: Object[]) => (args[0] as ExpoCalendarAttendeeObject).data.name);
        Property('role', (args: Object[]) => (args[0] as ExpoCalendarAttendeeObject).data.role);
        Property('type', (args: Object[]) => (args[0] as ExpoCalendarAttendeeObject).data.type);
        Property('status', (args: Object[]) => (args[0] as ExpoCalendarAttendeeObject).data.status);

        AsyncFunction('update', async (args: Object[]): Promise<null> => {
          const self = args[0] as ExpoCalendarAttendeeObject;
          const rawInput = args.length > 1 ? args[1] : undefined;
          const nullableFields = args.length > 2 && Array.isArray(args[2]) ? args[2] as string[] : undefined;
          const merged = buildGuestFromInput(rawInput, self.data);
          if (nullableFields !== undefined) {
            for (let i = 0; i < nullableFields.length; i++) {
              const key = nullableFields[i];
              if (key === 'name') {
                merged.name = merged.email;
              } else if (key === 'role') {
                merged.role = 'attendee';
              } else if (key === 'type') {
                merged.type = 'unknown';
              } else if (key === 'status') {
                merged.status = 'unknown';
              }
            }
          }
          merged.id = self.data.id;
          const savedId = await this.saveAttendeeRecord(merged, undefined);
          const eventId = savedId.split(':')[0] ?? '';
          if (eventId.length > 0) {
            const rows = await this.listAttendeesForEvent(eventId);
            const matched = rows.find((item: Guest) => item.id === savedId);
            if (matched !== undefined) {
              self.data = matched;
              return null;
            }
          }
          merged.id = savedId;
          self.data = merged;
          return null;
        });

        AsyncFunction('delete', async (args: Object[]): Promise<null> => {
          const self = args[0] as ExpoCalendarAttendeeObject;
          await this.deleteAttendeeById(self.data.id);
          return null;
        });
      });

      Class('ExpoCalendarReminder', () => {
        Constructor((): Object => {
          throw new ExpoError('ERR_UNAVAILABLE', 'Reminders are only available on iOS');
        });
      });
    });
  }
}

export { parseCalendarTimestamp };
