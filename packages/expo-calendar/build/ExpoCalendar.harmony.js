import { SharedObject, requireNativeModule, UnavailabilityError } from 'expo-modules-core';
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
        await store.saveEventAsync({ ...fields, id: this.id, calendarId: this.calendarId });
        Object.assign(this, fields);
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
    if (!Number.isFinite(Date.parse(start)) ||
        !Number.isFinite(Date.parse(end)) ||
        Date.parse(start) > Date.parse(end)) {
        throw new RangeError('Invalid calendar date range');
    }
    return (await store.getEventsAsync(start, end, ids)).map((data) => new Event(data));
}
class Calendar extends Entry {
    async createEvent(input) {
        return getEventById(await store.saveEventAsync({ ...input, calendarId: this.id }));
    }
    listEvents(start, end) {
        return listEvents([this.id], start, end);
    }
    async update(data) {
        await store.saveCalendarAsync({ ...data, id: this.id });
        Object.assign(this, data);
    }
    delete() {
        return store.deleteCalendarAsync(this.id);
    }
    addEventWithForm(input) {
        return store.createEventInCalendarAsync(input ?? {});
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