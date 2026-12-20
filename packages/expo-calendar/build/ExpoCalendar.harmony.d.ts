import { SharedObject } from 'expo-modules-core';
import type { PermissionResponse } from 'expo';
interface Data {
    id: string;
    calendarId?: string;
    title?: string;
    startDate?: string;
    endDate?: string;
    attendees?: Data[];
}
declare class Entry extends SharedObject {
    id: string;
    constructor(data: Data);
}
declare class Attendee extends Entry {
    update(fields: object): Promise<void>;
    delete(): Promise<void>;
}
declare class Event extends Entry {
    calendarId: string;
    attendees?: Data[];
    constructor(data: Data);
    getOccurrenceSync(): never;
    getAttendees(): Promise<Attendee[]>;
    createAttendee(input: object): Promise<Attendee>;
    editInCalendar(options?: object): Promise<object>;
    openInCalendar(options?: object): Promise<object>;
    update(fields: object): Promise<void>;
    delete(): Promise<void>;
}
declare class Reminder extends Entry {
    constructor(data: Data);
}
declare function getEventById(id: string): Promise<Event>;
declare function listEvents(ids: string[], start: string | Date, end: string | Date): Promise<Event[]>;
declare class Calendar extends Entry {
    createEvent(input: object): Promise<Event>;
    listEvents(start: string | Date, end: string | Date): Promise<Event[]>;
    update(data: object): Promise<void>;
    delete(): Promise<void>;
    addEventWithForm(input?: object): Promise<object>;
}
declare function getCalendars(): Promise<Calendar[]>;
declare function getCalendarById(id: string): Promise<Calendar>;
declare const _default: {
    ExpoCalendar: typeof Calendar;
    ExpoCalendarEvent: typeof Event;
    ExpoCalendarAttendee: typeof Attendee;
    ExpoCalendarReminder: typeof Reminder;
    getCalendars: typeof getCalendars;
    getCalendarById: typeof getCalendarById;
    listEvents: typeof listEvents;
    getEventById: typeof getEventById;
    createCalendar(input: object): Promise<Calendar>;
    getCalendarPermissions: () => Promise<PermissionResponse>;
    requestCalendarPermissions: () => Promise<PermissionResponse>;
};
export default _default;
//# sourceMappingURL=ExpoCalendar.harmony.d.ts.map