import { SharedObject, requireNativeModule, UnavailabilityError } from 'expo-modules-core';
import type { PermissionResponse } from 'expo';
interface Data {
  id: string;
  calendarId?: string;
  title?: string;
  startDate?: string;
  endDate?: string;
  attendees?: object[];
}
const store = requireNativeModule<{
  getCalendarsAsync(): Promise<Data[]>;
  getEventsAsync(start: string, end: string, ids: string[]): Promise<Data[]>;
  getEventByIdAsync(id: string): Promise<Data>;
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
class Attendee extends Entry {}
class Event extends Entry {
  calendarId!: string;
  attendees?: Data[];
  async getAttendees() {
    return (this.attendees ?? []).map((value) => new Attendee(value));
  }
  async update(fields: object) {
    await store.saveEventAsync({ ...fields, id: this.id, calendarId: this.calendarId });
    Object.assign(this, fields);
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
async function listEvents(ids: string[], start: string, end: string) {
  return (await store.getEventsAsync(start, end, ids)).map((data) => new Event(data));
}
class Calendar extends Entry {
  async createEvent(input: object) {
    return getEventById(await store.saveEventAsync({ ...input, calendarId: this.id }));
  }
  listEvents(start: string, end: string) {
    return listEvents([this.id], start, end);
  }
  async update(data: object) {
    await store.saveCalendarAsync({ ...data, id: this.id });
    Object.assign(this, data);
  }
  delete() {
    return store.deleteCalendarAsync(this.id);
  }
  addEventWithForm(input: object) {
    return store.createEventInCalendarAsync(input ?? {});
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
