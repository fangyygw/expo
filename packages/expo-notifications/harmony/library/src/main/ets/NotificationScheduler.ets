import { reminderAgentManager as reminders } from '@kit.BackgroundTasksKit';
import { deviceInfo } from '@kit.BasicServicesKit';
import { ExpoError, ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { notificationManager } from '@kit.NotificationKit';
import { Delivery, Notice, NotificationStore } from './NotificationStore';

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

// Expo weekdays start on Sunday, while Harmony starts on Monday. Only convert
// at the OS boundary; calendar date arithmetic here follows JavaScript Date.
function next(trigger: Trigger | null): number | null {
  const now = Date.now();
  if (!trigger || trigger.type === 'channel') return null;
  if (trigger.type === 'date') {
    if (!Number.isFinite(trigger.timestamp)) throw new ExpoError('ERR_TRIGGER', 'Expected a timestamp in milliseconds');
    return trigger.timestamp ?? null;
  }
  if (trigger.type === 'timeInterval') {
    const seconds = trigger.seconds ?? 0;
    if (!Number.isFinite(seconds) || seconds <= 0) throw new ExpoError('ERR_TRIGGER', 'Expected a positive interval');
    return now + seconds * 1000;
  }
  if (!['calendar', 'daily', 'weekly', 'monthly', 'yearly'].includes(trigger.type) ||
    trigger.timezone || trigger.weekOfMonth !== undefined || trigger.weekOfYear !== undefined || trigger.weekdayOrdinal !== undefined) {
    throw new ExpoError('ERR_TRIGGER_UNSUPPORTED', 'This trigger requires unsupported calendar fields');
  }
  validate(trigger.weekday, 1, 7);
  validate(trigger.hour, 0, 23);
  validate(trigger.minute, 0, 59);
  validate(trigger.second, 0, 59);
  validate(trigger.day, 1, 31);
  validate(trigger.month, 0, 11);
  validate(trigger.year, 1970, 9999);
  const date = new Date(now);
  date.setHours(trigger.hour ?? 0, trigger.minute ?? 0, trigger.second ?? 0, 0);
  if (trigger.year !== undefined) {
    if (trigger.year < date.getFullYear()) return null;
    if (trigger.year > date.getFullYear()) date.setFullYear(trigger.year, 0, 1);
  }
  for (let i = 0; i < 366 * 8; i++) {
    if (trigger.year !== undefined && date.getFullYear() > trigger.year) return null;
    if (date.getTime() > now && (trigger.weekday === undefined || date.getDay() + 1 === trigger.weekday) &&
      (trigger.day === undefined || date.getDate() === trigger.day) &&
      (trigger.month === undefined || date.getMonth() === trigger.month)) return date.getTime();
    date.setDate(date.getDate() + 1);
    date.setHours(trigger.hour ?? 0, trigger.minute ?? 0, trigger.second ?? 0, 0);
  }
  return null;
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
      year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate(),
      hour: date.getHours(), minute: date.getMinutes(), second: date.getSeconds()
    }
  };
  if (recurring(trigger)) {
    if (trigger.year !== undefined || (trigger.month !== undefined && !trigger.day) ||
      (trigger.weekday !== undefined && trigger.day !== undefined)) {
      throw new ExpoError('ERR_TRIGGER_UNSUPPORTED', 'Unsupported recurring calendar combination');
    }
    if (trigger.day !== undefined) {
      calendar.repeatDays = [trigger.day];
      calendar.repeatMonths = trigger.month === undefined ? [1,2,3,4,5,6,7,8,9,10,11,12] : [trigger.month + 1];
    } else {
      calendar.daysOfWeek = trigger.weekday === undefined ? [1,2,3,4,5,6,7] : [trigger.weekday === 1 ? 7 : trigger.weekday - 1];
    }
  }
  return calendar;
}

export class NotificationScheduler extends ExpoModule {
  public name: string = 'ExpoNotificationScheduler';
  private store: NotificationStore;
  private timers: Map<string, number> = new Map();
  private disposed: boolean = false;
  private pending: Promise<void> = Promise.resolve();
  constructor(context: ExpoModuleContext) {
    super(context);
    this.store = new NotificationStore(context);
    for (const item of this.store.all('schedule:') as Notice[]) this.arm(item);
    this.methods.set('getNextTriggerDateAsync', async (args: Object[]) => next(args[0] as Trigger));
    this.methods.set('getAllScheduledNotificationsAsync', async () => {
      await this.pending;
      const list = this.store.all('schedule:') as Notice[];
      return list.filter((item: Notice) => item.due > Date.now() || (item.trigger && recurring(item.trigger as Trigger)));
    });
    this.methods.set('scheduleNotificationAsync', async (args: Object[]): Promise<string> => {
      const job = this.pending.then(() => this.schedule(args));
      this.pending = job.then(() => {}, () => {});
      return job;
    });
    this.methods.set('cancelScheduledNotificationAsync', async (args: Object[]): Promise<null> => {
      const job = this.pending.then(() => this.cancel(args[0] as string));
      this.pending = job.catch(() => {});
      await job;
      return null;
    });
    this.methods.set('cancelAllScheduledNotificationsAsync', async (): Promise<null> => {
      const job = this.pending.then(async () => {
        for (const item of this.store.all('schedule:') as Notice[]) await this.cancel(item.identifier);
      });
      this.pending = job.catch(() => {});
      await job;
      return null;
    });
  }

  public override destroy(): void {
    this.disposed = true;
    this.timers.forEach((timer: number) => clearTimeout(timer));
    this.timers.clear();
  }

  private disarm(id: string): void {
    const timer = this.timers.get(id);
    if (timer !== undefined) clearTimeout(timer);
    this.timers.delete(id);
  }

  // ReminderAgent owns delivery. A running app must not publish a second
  // notification just to raise an event, so confirm presentation through the OS.
  private arm(item: Notice): void {
    this.disarm(item.identifier);
    if (this.disposed || !item.trigger) return;
    const trigger = item.trigger as Trigger;
    if (item.due <= Date.now()) {
      if (!recurring(trigger)) return;
      const following = next(trigger);
      if (!following) return;
      item.due = following;
    }
    const wait = Math.min(2147483647, item.due - Date.now() + 750);
    const timer = setTimeout(async () => {
      if (this.disposed || this.timers.get(item.identifier) !== timer) return;
      if (item.due > Date.now()) {
        this.arm(item);
        return;
      }
      try {
        const active = await notificationManager.getActiveNotifications();
        if (this.disposed || this.timers.get(item.identifier) !== timer) return;
        if (active.some((v: notificationManager.NotificationRequest) => v.id === item.systemId)) {
          const record = new Delivery(item);
          this.store.save('posted:' + item.identifier, record);
          this.context.emit('expo:ExpoNotificationsEmitter:onDidReceiveNotification', record);
        }
      } catch (error) {
        console.warn('Could not query scheduled notification state');
      }
      if (this.timers.get(item.identifier) === timer) this.arm(item);
    }, wait);
    this.timers.set(item.identifier, timer);
  }

  private async cancel(id: string): Promise<void> {
    const item = this.store.read('schedule:' + id) as Notice | null;
    if (item && item.reminderId >= 0 && (item.due > Date.now() || (item.trigger && recurring(item.trigger as Trigger)))) {
      await reminders.cancelReminder(item.reminderId);
    }
    this.disarm(id);
    this.store.save('schedule:' + id, null);
  }

  private async schedule(args: Object[]): Promise<string> {
    const id = args[0] as string;
    const trigger = args[2] as Trigger | null;
    const item = new Notice(id, args[1] as Record<string, Object>, trigger);
    const due = next(trigger);
    if (trigger && due === null && trigger.type !== 'channel') throw new ExpoError('ERR_TRIGGER', 'Invalid date');
    const previous = this.store.read('schedule:' + id) as Notice | null;
    item.systemId = previous?.systemId ?? this.store.nextId();
    if (!trigger || due === null || due <= Date.now()) {
      await this.store.deliver(item);
      if (previous) await this.cancel(id);
      return id;
    }
    item.due = due;
    const request = requestFor(trigger, due);
    request.notificationId = item.systemId;
    request.title = (item.content['title'] as string) ?? '';
    request.content = (item.content['body'] as string) ?? '';
    request.wantAgent = { pkgName: this.context.ability.applicationInfo.name, abilityName: this.context.ability.abilityInfo.name,
      parameters: { 'expoNotification': id } };
    request.tapDismissed = item.content['autoDismiss'] !== false;
    if (previous && (previous.due > Date.now() || (previous.trigger && recurring(previous.trigger as Trigger)))) {
      await reminders.updateReminder(previous.reminderId, request);
      item.reminderId = previous.reminderId;
    } else {
      item.reminderId = await reminders.publishReminder(request);
    }
    this.store.save('schedule:' + id, item);
    this.arm(item);
    await this.store.prefs.flush();
    return id;
  }
}
