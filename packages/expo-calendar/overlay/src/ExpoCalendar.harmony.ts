import { SharedObject, requireNativeModule, UnavailabilityError } from 'expo-modules-core';
import type { PermissionResponse } from 'expo';

interface Data {
  id: string;
  calendarId?: string;
  title?: string;
  startDate?: string;
  endDate?: string;
  attendees?: Data[];
}

function stringifyDateFields(value: unknown): unknown {
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (Array.isArray(value)) {
    return value.map(stringifyDateFields);
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      out[key] = stringifyDateFields(entry);
    }
    return out;
  }
  return value;
}

const store = requireNativeModule<{
  getCalendarsAsync(): Promise<Data[]>;
  getEventsAsync(start: string, end: string, ids: string[]): Promise<Data[]>;
  getEventByIdAsync(id: string): Promise<Data>;
  getAttendeesForEventAsync(id: string): Promise<Data[]>;
  saveAttendeeForEventAsync(input: object, eventId: string | null): Promise<string>;
  deleteAttendeeAsync(id: string): Promise<void>;
  editEventInCalendarAsync(input: object): Promise<object>;
  openEventInCalendarAsync(input: object): Promise<object>;
  saveCalendarAsync(data: object): Promise<string>;
  deleteCalendarAsync(id: string): Promise<void>;
  saveEventAsync(data: object): Promise<string>;
  deleteEventAsync(data: object): Promise<void>;
  createEventInCalendarAsync(input: object): Promise<object>;
  getCalendarPermissions(): Promise<PermissionResponse>;
  requestCalendarPermissions(): Promise<PermissionResponse>;
}>('CalendarNext');

class Entry extends SharedObject {
  id: string;
  constructor(data: Data) {
    super();
    this.id = data.id;
    Object.assign(this, data);
  }
}

class Attendee extends Entry {
  async update(fields: object) {
    const id = await store.saveAttendeeForEventAsync({ ...fields, id: this.id }, null);
    Object.assign(this, fields, { id });
  }
  async delete() {
    await store.deleteAttendeeAsync(this.id);
  }
}

class Event extends Entry {
  calendarId: string;
  attendees?: Data[];
  constructor(data: Data) {
    super(data);
    this.calendarId = data.calendarId ?? '';
    this.attendees = data.attendees;
  }
  getOccurrenceSync(): never {
    throw new UnavailabilityError('ExpoCalendarEvent', 'getOccurrenceSync');
  }
  async getAttendees() {
    this.attendees = await store.getAttendeesForEventAsync(this.id);
    return this.attendees.map((value) => new Attendee(value));
  }
  async createAttendee(input: object) {
    const id = await store.saveAttendeeForEventAsync(input, this.id);
    return new Attendee({ ...input, id });
  }
  editInCalendar(options?: object) {
    return store.editEventInCalendarAsync({ ...options, id: this.id });
  }
  openInCalendar(options?: object) {
    return store.openEventInCalendarAsync({ ...options, id: this.id });
  }
  async update(fields: object) {
    const normalized = stringifyDateFields(fields) as Record<string, unknown>;
    await store.saveEventAsync({ ...normalized, id: this.id, calendarId: this.calendarId });
    Object.assign(this, normalized);
  }
  async delete() {
    await store.deleteEventAsync({ id: this.id });
  }
}

class Reminder extends Entry {
  constructor(data: Data) {
    super(data);
    throw new UnavailabilityError('Calendar', 'reminders');
  }
}

async function getEventById(id: string) {
  return new Event(await store.getEventByIdAsync(id));
}

async function listEvents(ids: string[], start: string | Date, end: string | Date) {
  const startIso = start instanceof Date ? start.toISOString() : start;
  const endIso = end instanceof Date ? end.toISOString() : end;
  if (
    !Number.isFinite(Date.parse(startIso)) ||
    !Number.isFinite(Date.parse(endIso)) ||
    Date.parse(startIso) > Date.parse(endIso)
  ) {
    throw new RangeError('Invalid calendar date range');
  }
  return (await store.getEventsAsync(startIso, endIso, ids)).map((data) => new Event(data));
}

class Calendar extends Entry {
  async createEvent(input: object) {
    const normalized = stringifyDateFields(input) as Record<string, unknown>;
    return getEventById(await store.saveEventAsync({ ...normalized, calendarId: this.id }));
  }
  listEvents(start: string | Date, end: string | Date) {
    return listEvents([this.id], start, end);
  }
  async update(data: object) {
    await store.saveCalendarAsync({ ...data, id: this.id });
    const refreshed = await getCalendarById(this.id);
    Object.assign(this, refreshed);
  }
  delete() {
    return store.deleteCalendarAsync(this.id);
  }
  addEventWithForm(input?: object) {
    const normalized = (stringifyDateFields(input ?? {}) ?? {}) as object;
    return store.createEventInCalendarAsync(normalized);
  }
}

async function getCalendars() {
  return (await store.getCalendarsAsync()).map((data) => new Calendar(data));
}

async function getCalendarById(id: string) {
  const result = (await getCalendars()).find((item) => item.id === id);
  if (!result) throw new Error('Calendar not found');
  return result;
}

export default {
  ExpoCalendar: Calendar,
  ExpoCalendarEvent: Event,
  ExpoCalendarAttendee: Attendee,
  ExpoCalendarReminder: Reminder,
  getCalendars,
  getCalendarById,
  listEvents,
  getEventById,
  async createCalendar(input: object) {
    return getCalendarById(await store.saveCalendarAsync(input));
  },
  getCalendarPermissions: store.getCalendarPermissions,
  requestCalendarPermissions: store.requestCalendarPermissions,
};
