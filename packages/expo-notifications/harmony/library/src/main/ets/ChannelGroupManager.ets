import {
  AsyncFunction,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';
import { NotificationChannelRecord } from './ChannelManager';
import { NotificationStore } from './NotificationStore';

class NotificationChannelGroupRecord {
  public id: string;
  public name: string | null = null;
  public description: string | null = null;
  public isBlocked: boolean = false;
  public channels: NotificationChannelRecord[] = [];

  constructor(id: string, input: Record<string, Object>, channels: NotificationChannelRecord[]) {
    this.id = id;
    const nameVal = input['name'];
    this.name = typeof nameVal === 'string' ? (nameVal as string) : null;
    const descVal = input['description'];
    this.description = typeof descVal === 'string' ? (descVal as string) : null;
    this.isBlocked = input['isBlocked'] === true;
    this.channels = channels;
  }
}

function hydrateGroup(
  store: NotificationStore,
  id: string,
  raw: Record<string, Object>
): NotificationChannelGroupRecord {
  const allChannels = store.all('Channel:');
  const matching: NotificationChannelRecord[] = [];
  for (let i = 0; i < allChannels.length; i++) {
    const ch = allChannels[i] as Record<string, Object>;
    if (ch['groupId'] === id) {
      matching.push(new NotificationChannelRecord(String(ch['id'] ?? ''), ch));
    }
  }
  return new NotificationChannelGroupRecord(id, raw, matching);
}

export class ChannelGroupManager extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoNotificationChannelGroupManager');
      const store = new NotificationStore(this.appContext);
      const prefix: string = 'ChannelGroup:';
      AsyncFunction('getNotificationChannelGroupsAsync', async (): Promise<NotificationChannelGroupRecord[]> => {
        const rows = store.all(prefix);
        return rows.map((row: Object) => {
          const rec = row as Record<string, Object>;
          return hydrateGroup(store, String(rec['id'] ?? ''), rec);
        });
      });
      AsyncFunction('getNotificationChannelGroupAsync', async (args: Object[]): Promise<NotificationChannelGroupRecord | null> => {
        const id = String(args[0]);
        const row = store.read(prefix + id) as Record<string, Object> | null;
        return row !== null ? hydrateGroup(store, id, row) : null;
      });
      AsyncFunction('setNotificationChannelGroupAsync', async (args: Object[]): Promise<NotificationChannelGroupRecord> => {
        const id = args[0] as string;
        const input = args[1] as Record<string, Object>;
        const hydrated = hydrateGroup(store, id, input);
        const persisted: Record<string, Object> = { 'id': id };
        if (hydrated.name !== null) {
          persisted['name'] = hydrated.name;
        }
        if (hydrated.description !== null) {
          persisted['description'] = hydrated.description;
        }
        persisted['isBlocked'] = hydrated.isBlocked;
        store.save(prefix + id, persisted);
        return hydrated;
      });
      AsyncFunction('deleteNotificationChannelGroupAsync', async (args: Object[]): Promise<null> => {
        store.save(prefix + String(args[0]), null);
        return null;
      });
    });
  }
}
