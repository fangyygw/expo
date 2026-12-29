import { notificationManager as notifications } from '@kit.NotificationKit';
import {
  AsyncFunction,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';
import { NotificationStore, slotTypeFor } from './NotificationStore';

class ChannelAudioFlags {
  public enforceAudibility: boolean = false;
  public requestHardwareAudioVideoSynchronization: boolean = false;

  constructor(raw?: Record<string, Object>) {
    if (raw !== undefined) {
      this.enforceAudibility = raw['enforceAudibility'] === true;
      this.requestHardwareAudioVideoSynchronization = raw['requestHardwareAudioVideoSynchronization'] === true;
    }
  }
}

class ChannelAudioAttributes {
  public usage: number = 5;
  public contentType: number = 4;
  public flags: ChannelAudioFlags;

  constructor(raw?: Record<string, Object>) {
    if (raw !== undefined) {
      const usageVal = raw['usage'];
      const contentTypeVal = raw['contentType'];
      if (typeof usageVal === 'number' && Number.isFinite(usageVal as number)) {
        this.usage = usageVal as number;
      }
      if (typeof contentTypeVal === 'number' && Number.isFinite(contentTypeVal as number)) {
        this.contentType = contentTypeVal as number;
      }
      const flagsVal = raw['flags'];
      this.flags = (flagsVal !== undefined && flagsVal !== null && typeof flagsVal === 'object')
        ? new ChannelAudioFlags(flagsVal as Record<string, Object>)
        : new ChannelAudioFlags();
    } else {
      this.flags = new ChannelAudioFlags();
    }
  }
}

export class NotificationChannelRecord {
  public id: string;
  public name: string | null = null;
  public importance: number = 5;
  public bypassDnd: boolean = false;
  public description: string | null = null;
  public groupId: string | null = null;
  public lightColor: string = '#00000000';
  public lockscreenVisibility: number = 0;
  public showBadge: boolean = true;
  public sound: string | null = 'default';
  public audioAttributes: ChannelAudioAttributes;
  public vibrationPattern: number[] | null = null;
  public enableLights: boolean = false;
  public enableVibrate: boolean = false;

  constructor(id: string, input: Record<string, Object>) {
    this.id = id;
    const nameVal = input['name'];
    this.name = typeof nameVal === 'string' ? (nameVal as string) : null;
    const impVal = input['importance'];
    if (typeof impVal === 'number' && Number.isFinite(impVal as number)) {
      this.importance = impVal as number;
    }
    this.bypassDnd = input['bypassDnd'] === true;
    const descVal = input['description'];
    this.description = typeof descVal === 'string' ? (descVal as string) : null;
    const groupVal = input['groupId'];
    this.groupId = typeof groupVal === 'string' ? (groupVal as string) : null;
    const lightVal = input['lightColor'];
    if (typeof lightVal === 'string' && (lightVal as string).length > 0) {
      this.lightColor = lightVal as string;
    }
    const visVal = input['lockscreenVisibility'];
    if (typeof visVal === 'number' && Number.isFinite(visVal as number)) {
      this.lockscreenVisibility = visVal as number;
    }
    this.showBadge = input['showBadge'] !== false;
    const soundVal = input['sound'];
    if (soundVal === null) {
      this.sound = null;
    } else if (typeof soundVal === 'string') {
      this.sound = soundVal === 'default' ? 'default' : 'custom';
    } else {
      this.sound = 'default';
    }
    const audioVal = input['audioAttributes'];
    this.audioAttributes = (audioVal !== undefined && audioVal !== null && typeof audioVal === 'object')
      ? new ChannelAudioAttributes(audioVal as Record<string, Object>)
      : new ChannelAudioAttributes();
    const vibVal = input['vibrationPattern'];
    this.vibrationPattern = Array.isArray(vibVal) ? (vibVal as number[]) : null;
    this.enableLights = input['enableLights'] === true;
    this.enableVibrate = input['enableVibrate'] === true;
  }
}

export class ChannelManager extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoNotificationChannelManager');
      const store = new NotificationStore(this.appContext);
      const prefix: string = 'Channel:';
      const soundPrefix: string = 'ChannelSound:';
      AsyncFunction('getNotificationChannelsAsync', async (): Promise<NotificationChannelRecord[]> => {
        const rows = store.all(prefix);
        return rows.map((row: Object) => {
          const rec = row as Record<string, Object>;
          return new NotificationChannelRecord(String(rec['id'] ?? ''), rec);
        });
      });
      AsyncFunction('getNotificationChannelAsync', async (args: Object[]): Promise<NotificationChannelRecord | null> => {
        const id = String(args[0]);
        const row = store.read(prefix + id) as Record<string, Object> | null;
        return row !== null ? new NotificationChannelRecord(id, row) : null;
      });
      AsyncFunction('setNotificationChannelAsync', async (args: Object[]): Promise<NotificationChannelRecord> => {
        const id = args[0] as string;
        const raw = args[1] as Record<string, Object>;
        const record = new NotificationChannelRecord(id, raw);
        store.save(prefix + id, record);
        const rawSound = raw['sound'];
        if (typeof rawSound === 'string' && (rawSound as string).length > 0 && rawSound !== 'default') {
          store.save(soundPrefix + id, rawSound as string);
        } else {
          store.save(soundPrefix + id, null);
        }
        try {
          await notifications.addSlot(slotTypeFor(record.importance, true, record.sound !== null));
        } catch (_err) {
          // Slot may already exist or not be modifiable on this device.
        }
        return record;
      });
      AsyncFunction('deleteNotificationChannelAsync', async (args: Object[]): Promise<null> => {
        const id = String(args[0]);
        store.save(prefix + id, null);
        store.save(soundPrefix + id, null);
        return null;
      });
    });
  }
}
