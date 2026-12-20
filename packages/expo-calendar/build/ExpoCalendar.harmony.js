import { SharedObject, requireNativeModule, UnavailabilityError } from 'expo-modules-core';
function stringifyDateFields(value) {
    if (value instanceof Date) {
        return value.toISOString();
    }
    if (Array.isArray(value)) {
        return value.map(stringifyDateFields);
    }
    if (value !== null && typeof value === 'object') {
        const out = {};
        for (const [key, entry] of Object.entries(value)) {
            out[key] = stringifyDateFields(entry);
        }
        return out;
    }
    return value;
}
const store = requireNativeModule('CalendarNext');
class Entry extends SharedObject {
    id;
    constructor(data) {
        super();
        this.id = data.id;
        Object.assign(this, data);
    }
}
class Attendee extends Entry {
    async update(fields) {
        const id = await store.saveAttendeeForEventAsync({ ...fields, id: this.id }, null);
        Object.assign(this, fields, { id });
    }
    async delete() {
        await store.deleteAttendeeAsync(this.id);
    }
}
class Event extends Entry {
    calendarId;
    attendees;
    constructor(data) {
        super(data);
        this.calendarId = data.calendarId ?? '';
        this.attendees = data.attendees;
    }
    getOccurrenceSync() {
        throw new UnavailabilityError('ExpoCalendarEvent', 'getOccurrenceSync');
    }
    async getAttendees() {
        this.attendees = await store.getAttendeesForEventAsync(this.id);
        return this.attendees.map((value) => new Attendee(value));
    }
    async createAttendee(input) {
        const id = await store.saveAttendeeForEventAsync(input, this.id);
        return new Attendee({ ...input, id });
    }
    editInCalendar(options) {
        return store.editEventInCalendarAsync({ ...options, id: this.id });
    }
    openInCalendar(options) {
        return store.openEventInCalendarAsync({ ...options, id: this.id });
    }
    async update(fields) {
        const normalized = stringifyDateFields(fields);
        await store.saveEventAsync({ ...normalized, id: this.id, calendarId: this.calendarId });
        Object.assign(this, normalized);
    }
    async delete() {
        await store.deleteEventAsync({ id: this.id });
    }
}
class Reminder extends Entry {
    constructor(data) {
        super(data);
        throw new UnavailabilityError('Calendar', 'reminders');
    }
}
async function getEventById(id) {
    return new Event(await store.getEventByIdAsync(id));
}
async function listEvents(ids, start, end) {
    const startIso = start instanceof Date ? start.toISOString() : start;
    const endIso = end instanceof Date ? end.toISOString() : end;
    if (!Number.isFinite(Date.parse(startIso)) ||
        !Number.isFinite(Date.parse(endIso)) ||
        Date.parse(startIso) > Date.parse(endIso)) {
        throw new RangeError('Invalid calendar date range');
    }
    return (await store.getEventsAsync(startIso, endIso, ids)).map((data) => new Event(data));
}
class Calendar extends Entry {
    async createEvent(input) {
        const normalized = stringifyDateFields(input);
        return getEventById(await store.saveEventAsync({ ...normalized, calendarId: this.id }));
    }
    listEvents(start, end) {
        return listEvents([this.id], start, end);
    }
    async update(data) {
        await store.saveCalendarAsync({ ...data, id: this.id });
        const refreshed = await getCalendarById(this.id);
        Object.assign(this, refreshed);
    }
    delete() {
        return store.deleteCalendarAsync(this.id);
    }
    addEventWithForm(input) {
        const normalized = (stringifyDateFields(input ?? {}) ?? {});
        return store.createEventInCalendarAsync(normalized);
    }
}
async function getCalendars() {
    return (await store.getCalendarsAsync()).map((data) => new Calendar(data));
}
async function getCalendarById(id) {
    const result = (await getCalendars()).find((item) => item.id === id);
    if (!result)
        throw new Error('Calendar not found');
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
    async createCalendar(input) {
        return getCalendarById(await store.saveCalendarAsync(input));
    },
    getCalendarPermissions: store.getCalendarPermissions,
    requestCalendarPermissions: store.requestCalendarPermissions,
};
//# sourceMappingURL=ExpoCalendar.harmony.js.map