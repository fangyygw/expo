import {
  AsyncFunction,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';
import { NotificationStore } from './NotificationStore';

export class ChannelManager extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoNotificationChannelManager');
      const store = new NotificationStore(this.appContext);
      const prefix: string = 'Channel:';
      AsyncFunction('getNotificationChannelsAsync', async (): Promise<Object[]> => {
        return store.all(prefix);
      });
      AsyncFunction('getNotificationChannelAsync', async (args: Object[]): Promise<Object | null> => {
        return store.read(prefix + String(args[0]));
      });
      AsyncFunction('setNotificationChannelAsync', async (args: Object[]): Promise<Record<string, Object>> => {
        const id = args[0] as string;
        const record = args[1] as Record<string, Object>;
        record['id'] = id;
        store.save(prefix + id, record);
        return record;
      });
      AsyncFunction('deleteNotificationChannelAsync', async (args: Object[]): Promise<boolean> => {
        const key = prefix + String(args[0]);
        const present = store.read(key) !== null;
        store.save(key, null);
        return present;
      });
    });
  }
}
