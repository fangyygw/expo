import notification from '@ohos.notification';
import { reminderAgentManager as reminders } from '@kit.BackgroundTasksKit';
import { i18n } from '@kit.LocalizationKit';
import { BusinessError, deviceInfo } from '@kit.BasicServicesKit';
import {
  AsyncFunction,
  ExpoError,
  ExpoModuleContext,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnDestroy,
} from '@expo-rnoh/expo-modules-core';
import { notificationManager } from '@kit.NotificationKit';
import { Delivery, nonEmptyText, Notice, NotificationStore, PublicNotice } from './NotificationStore';

interface Trigger {
  type: string;
  timestamp?: number;
  seconds?: number;
  repeats?: boolean;
  minute?: number;
  hour?: number;
  weekday?: number;
  day?: number;
  month?: number;
  year?: number;
  second?: number;
  timezone?: string;
  weekOfMonth?: number;
  weekOfYear?: number;
  weekdayOrdinal?: number;
}

function validate(value: number | undefined, min: number, max: number): void {
  if (value !== undefined && (!Number.isInteger(value) || value < min || value > max)) {
    throw new ExpoError('ERR_TRIGGER', 'Invalid trigger date component');
  }
}

function recurring(trigger: Trigger): boolean {
  return trigger.repeats === true || ['daily', 'weekly', 'monthly', 'yearly'].includes(trigger.type);
}

const dayMs: number = 86400000;
function isComplex(t: Trigger): boolean {
  return (
    t.timezone !== undefined ||
    t.weekOfMonth !== undefined ||
    t.weekOfYear !== undefined ||
    t.weekdayOrdinal !== undefined
  );
}

function nextCalendarTime(t: Trigger, now: number): number | null {
  const isCalendar = t.type === 'calendar';
  validate(t.year, 1970, 9999);
  validate(t.month, isCalendar ? 1 : 0, isCalendar ? 12 : 11);
  validate(t.day, 1, 31);
  validate(t.weekday, 1, 7);
  validate(t.hour, 0, 23);
  validate(t.minute, 0, 59);
  validate(t.second, 0, 59);
  validate(t.weekdayOrdinal, -5, 5);
  if (t.weekdayOrdinal === 0) {
    throw new ExpoError('ERR_TRIGGER', 'Weekday ordinal cannot be zero');
  }
  validate(t.weekOfMonth, 1, 6);
  validate(t.weekOfYear, 1, 53);
  if (t.timezone !== undefined && t.timezone !== 'UTC' && !i18n.TimeZone.getAvailableIDs().includes(t.timezone)) {
    throw new ExpoError('ERR_TRIGGER', 'Unknown timezone');
  }
  const targetMonth = t.month === undefined ? undefined : (isCalendar ? t.month - 1 : t.month);
  const zone = t.timezone === undefined ? i18n.getTimeZone() : i18n.getTimeZone(t.timezone);
  const wall = (epoch: number): number => epoch + zone.getOffset(epoch);
  const today = new Date(wall(now));
  if (t.year !== undefined && today.getUTCFullYear() > t.year) {
    return null;
  }
  if (t.year !== undefined && today.getUTCFullYear() < t.year) {
    today.setUTCFullYear(t.year, 0, 1);
  }
  today.setUTCHours(t.hour ?? 0, t.minute ?? 0, t.second ?? 0, 0);
  const start = today.getTime();
  for (let i = 0; i < 366 * 8; i++) {
    const desired = start + i * dayMs;
    const d = new Date(desired);
    const year = d.getUTCFullYear();
    const month = d.getUTCMonth();
    const day = d.getUTCDate();
    if (t.year !== undefined && year > t.year) {
      return null;
    }
    if (
      (targetMonth !== undefined && targetMonth !== month) ||
      (t.day !== undefined && day !== t.day) ||
      (t.weekday !== undefined && t.weekday !== d.getUTCDay() + 1)
    ) {
      continue;
    }
    if (t.weekdayOrdinal !== undefined) {
      const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
      const ordinal = t.weekdayOrdinal > 0 ? Math.ceil(day / 7) : -1 - Math.floor((days - day) / 7);
      if (ordinal !== t.weekdayOrdinal) {
        continue;
      }
    }
    if (
      t.weekOfMonth !== undefined &&
      Math.ceil((day + new Date(Date.UTC(year, month, 1)).getUTCDay()) / 7) !== t.weekOfMonth
    ) {
      continue;
    }
    if (t.weekOfYear !== undefined) {
      const thursday = new Date(Date.UTC(year, month, day + 3 - ((d.getUTCDay() + 6) % 7)));
      const week =
        1 +
        Math.floor((thursday.getTime() - Date.UTC(thursday.getUTCFullYear(), 0, 1)) / (dayMs * 7));
      if (week !== t.weekOfYear) {
        continue;
      }
    }
    // Both offsets around a DST transition must be checked. A nonexistent
    // local time has no match and an overlap can have two successive matches.
    let first = Infinity;
    for (const probe of [desired - dayMs, desired, desired + dayMs]) {
      const epoch = desired - (wall(probe) - probe);
      if (epoch > now && epoch < first && wall(epoch) === desired) {
        first = epoch;
      }
    }
    if (first !== Infinity) {
      return first;
    }
  }
  return null;
}

// Expo weekdays start on Sunday, while Harmony starts on Monday. Only convert
// at the OS boundary; calendar date arithmetic here follows JavaScript Date.
function next(trigger: Trigger | null): number | null {
  const now = Date.now();
  if (!trigger || trigger.type === 'channel') {
    return null;
  }
  if (trigger.type === 'date') {
    if (!Number.isFinite(trigger.timestamp)) {
      throw new ExpoError('ERR_TRIGGER', 'Expected a timestamp in milliseconds');
    }
    const ts = trigger.timestamp as number;
    return ts <= now ? null : ts;
  }
  if (trigger.type === 'timeInterval') {
    const seconds = trigger.seconds ?? 0;
    if (!Number.isFinite(seconds) || seconds <= 0) {
      throw new ExpoError('ERR_TRIGGER', 'Expected a positive interval');
    }
    return now + seconds * 1000;
  }
  if (!['calendar', 'daily', 'weekly', 'monthly', 'yearly'].includes(trigger.type)) {
    throw new ExpoError('ERR_TRIGGER_UNSUPPORTED', 'Unknown calendar trigger type');
  }
  return nextCalendarTime(trigger, now);
}

function toReminderSlotType(slotValue: number): notification.SlotType {
  if (slotValue === 1) {
    return notification.SlotType.SOCIAL_COMMUNICATION;
  }
  if (slotValue === 2) {
    return notification.SlotType.SERVICE_INFORMATION;
  }
  if (slotValue === 3) {
    return notification.SlotType.CONTENT_INFORMATION;
  }
  return notification.SlotType.OTHER_TYPES;
}

function requestFor(trigger: Trigger, due: number): reminders.ReminderRequest {
  if (trigger.type === 'timeInterval') {
    const timer: reminders.ReminderRequestTimer = {
      reminderType: reminders.ReminderType.REMINDER_TYPE_TIMER,
      triggerTimeInSeconds: Math.max(1, Math.ceil((due - Date.now()) / 1000))
    };
    if (trigger.repeats) {
      if (deviceInfo.sdkApiVersion < 26 || !trigger.seconds || trigger.seconds < 86400) {
        throw new ExpoError('ERR_TRIGGER_UNSUPPORTED', 'Harmony repeating timers require API 26 and an interval of at least one day');
      }
      timer.repeatInterval = Math.ceil(trigger.seconds);
      timer.repeatCount = 0;
    }
    return timer;
  }
  const date = new Date(due);
  const calendar: reminders.ReminderRequestCalendar = {
    reminderType: reminders.ReminderType.REMINDER_TYPE_CALENDAR,
    dateTime: {
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      day: date.getDate(),
      hour: date.getHours(),
      minute: date.getMinutes(),
      second: date.getSeconds()
    }
  };
  if (recurring(trigger)) {
    if (isComplex(trigger) || trigger.year !== undefined || (trigger.month !== undefined && !trigger.day) ||
      (trigger.weekday !== undefined && trigger.day !== undefined)) {
      throw new ExpoError('ERR_TRIGGER_UNSUPPORTED', 'Unsupported recurring calendar combination');
    }
    if (trigger.type === 'calendar' && trigger.day === undefined && trigger.weekday === undefined && trigger.hour === undefined) {
      throw new ExpoError('ERR_TRIGGER_UNSUPPORTED', 'Harmony recurring calendar triggers require at least an hour component');
    }
    if (trigger.day !== undefined) {
      calendar.repeatDays = [trigger.day];
      if (trigger.month === undefined) {
        calendar.repeatMonths = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
      } else {
        calendar.repeatMonths = [trigger.type === 'calendar' ? trigger.month : trigger.month + 1];
      }
    } else {
      calendar.daysOfWeek = trigger.weekday === undefined
        ? [1, 2, 3, 4, 5, 6, 7]
        : [trigger.weekday === 1 ? 7 : trigger.weekday - 1];
    }
  }
  return calendar;
}

export class NotificationScheduler extends Module {
  private store: NotificationStore;
  private timers: Map<string, number> = new Map();
  private disposed: boolean = false;
  private pending: Promise<void> = Promise.resolve();

  constructor(context: ExpoModuleContext) {
    super(context);
    this.store = new NotificationStore(context);
    for (const item of this.store.all('schedule:') as Notice[]) {
      this.arm(item);
    }
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoNotificationScheduler');
      AsyncFunction('getNextTriggerDateAsync', async (args: Object[]): Promise<number | null> => {
        const trigger = args.length > 0 ? (args[0] as Trigger | null) : null;
        if (!trigger || trigger.type === 'channel') {
          throw new ExpoError('ERR_NOTIFICATIONS_INVALID_CALENDAR_TRIGGER', 'Trigger does not have a next trigger date');
        }
        return next(trigger);
      });
      AsyncFunction('getAllScheduledNotificationsAsync', async (): Promise<PublicNotice[]> => {
        await this.pending;
        const list = this.store.all('schedule:') as Notice[];
        const active = list.filter((item: Notice) => item.due > Date.now() || (item.trigger !== null && recurring(item.trigger as Trigger)));
        return active.map((item: Notice) => this.store.toPublicNotice(item));
      });
      AsyncFunction('scheduleNotificationAsync', async (args: Object[]): Promise<string> => {
        const job = this.pending.then(() => this.schedule(args));
        this.pending = job.then(() => {}, () => {});
        return job;
      });
      AsyncFunction('cancelScheduledNotificationAsync', async (args: Object[]): Promise<null> => {
        const job = this.pending.then(() => this.cancel(args[0] as string));
        this.pending = job.catch(() => {});
        await job;
        return null;
      });
      AsyncFunction('cancelAllScheduledNotificationsAsync', async (): Promise<null> => {
        const job = this.pending.then(async () => {
          try {
            await reminders.cancelAllReminders();
          } catch {
            // Ignore when no OS reminders exist
          }
          for (const item of this.store.all('schedule:') as Notice[]) {
            this.disarm(item.identifier);
            this.store.save('schedule:' + item.identifier, null);
          }
        });
        this.pending = job.catch(() => {});
        await job;
        return null;
      });
      OnDestroy(() => {
        this.disposed = true;
        this.timers.forEach((timer: number) => clearTimeout(timer));
        this.timers.clear();
      });
    });
  }

  private disarm(id: string): void {
    const timer = this.timers.get(id);
    if (timer !== undefined) {
      clearTimeout(timer);
    }
    this.timers.delete(id);
  }

  // ReminderAgent owns delivery. A running app must not publish a second
  // notification just to raise an event, so confirm presentation through the OS.
  private arm(item: Notice): void {
    this.disarm(item.identifier);
    if (this.disposed || !item.trigger) {
      return;
    }
    const trigger = item.trigger as Trigger;
    if (item.due <= Date.now()) {
      if (!recurring(trigger)) {
        return;
      }
      if (trigger.type === 'timeInterval' && trigger.seconds && trigger.seconds > 0) {
        const period = Math.ceil(trigger.seconds) * 1000;
        const periods = Math.floor((Date.now() - item.due) / period) + 1;
        item.due += periods * period;
      } else {
        const following = next(trigger);
        if (!following) {
          return;
        }
        item.due = following;
      }
      this.store.save('schedule:' + item.identifier, item);
    }
    const wait = Math.min(2147483647, item.due - Date.now() + 750);
    const timer = setTimeout(async () => {
      if (this.disposed || this.timers.get(item.identifier) !== timer) {
        return;
      }
      if (item.due > Date.now()) {
        this.arm(item);
        return;
      }
      try {
        const active = await notificationManager.getActiveNotifications();
        if (this.disposed || this.timers.get(item.identifier) !== timer) {
          return;
        }
        if (active.some((v: notificationManager.NotificationRequest) => v.id === item.systemId)) {
          const record = new Delivery(item);
          this.store.save('posted:' + item.identifier, record);
          this.context.sendModuleEvent(
            'ExpoNotificationsEmitter',
            'onDidReceiveNotification',
            this.store.toPublicDelivery(record)
          );
        }
      } catch (_error) {
        console.warn('Could not query scheduled notification state');
      }
      if (this.timers.get(item.identifier) === timer) {
        this.arm(item);
      }
    }, wait);
    this.timers.set(item.identifier, timer);
  }

  private async cancel(id: string): Promise<void> {
    const item = this.store.read('schedule:' + id) as Notice | null;
    if (item && item.reminderId >= 0) {
      try {
        await reminders.cancelReminder(item.reminderId);
      } catch {
        // Reminder may have already expired or been dismissed
      }
    }
    this.disarm(id);
    this.store.save('schedule:' + id, null);
  }

  private async publishWithCleanup(request: reminders.ReminderRequest): Promise<number> {
    for (const old of this.store.all('schedule:') as Notice[]) {
      if (old.due <= Date.now() && !(old.trigger && recurring(old.trigger as Trigger))) {
        await this.cancel(old.identifier);
      }
    }
    try {
      return await reminders.publishReminder(request);
    } catch (error) {
      const code = (error as BusinessError).code;
      const activeTracked = this.store.all('schedule:') as Notice[];
      if (code === 1700002 && activeTracked.length === 0) {
        try {
          await reminders.cancelAllReminders();
        } catch {
          // Ignore cleanup errors before single retry
        }
        return await reminders.publishReminder(request);
      }
      throw error as Error;
    }
  }

  private async schedule(args: Object[]): Promise<string> {
    const id = args[0] as string;
    const trigger = args[2] as Trigger | null;
    const item = new Notice(id, args[1] as Record<string, Object>, trigger);
    const previous = this.store.read('schedule:' + id) as Notice | null;
    item.systemId = previous?.systemId ?? this.store.nextId();
    if (!trigger || trigger.type === 'channel') {
      await this.store.deliver(item);
      if (previous) {
        await this.cancel(id);
      }
      return id;
    }
    const due = next(trigger);
    if (trigger.type === 'date' && due === null) {
      if (previous) {
        await this.cancel(id);
      }
      return id;
    }
    if (due === null) {
      throw new ExpoError('ERR_TRIGGER', 'Invalid date');
    }
    item.due = due;
    const request = requestFor(trigger, due);
    request.notificationId = item.systemId;
    request.title = nonEmptyText(item.content['title'], ' ');
    request.content = nonEmptyText(item.content['body'], ' ');
    const slotValue = this.store.slotTypeForItem(item, true, true) as number;
    request.slotType = toReminderSlotType(slotValue);
    request.wantAgent = {
      pkgName: this.context.ability.applicationInfo.name,
      abilityName: this.context.ability.abilityInfo.name,
      parameters: { 'expoNotification': id }
    };
    request.tapDismissed = item.content['autoDismiss'] !== false;
    if (previous && (previous.due > Date.now() || (previous.trigger && recurring(previous.trigger as Trigger)))) {
      try {
        await reminders.updateReminder(previous.reminderId, request);
        item.reminderId = previous.reminderId;
      } catch (_updateError) {
        item.reminderId = await this.publishWithCleanup(request);
      }
    } else {
      item.reminderId = await this.publishWithCleanup(request);
    }
    this.store.save('schedule:' + id, item);
    this.arm(item);
    return id;
  }
}
