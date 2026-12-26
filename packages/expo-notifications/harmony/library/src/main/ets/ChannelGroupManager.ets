import {
  AsyncFunction,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';
import { NotificationStore } from './NotificationStore';

export class ChannelGroupManager extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoNotificationChannelGroupManager');
      const store = new NotificationStore(this.appContext);
      const prefix: string = 'ChannelGroup:';
      AsyncFunction('getNotificationChannelGroupsAsync', async (): Promise<Object[]> => {
        return store.all(prefix);
      });
      AsyncFunction('getNotificationChannelGroupAsync', async (args: Object[]): Promise<Object | null> => {
        return store.read(prefix + String(args[0]));
      });
      AsyncFunction('setNotificationChannelGroupAsync', async (args: Object[]): Promise<Record<string, Object>> => {
        const id = args[0] as string;
        const record = args[1] as Record<string, Object>;
        record['id'] = id;
        store.save(prefix + id, record);
        return record;
      });
      AsyncFunction('deleteNotificationChannelGroupAsync', async (args: Object[]): Promise<boolean> => {
        const key = prefix + String(args[0]);
        const present = store.read(key) !== null;
        store.save(key, null);
        return present;
      });
    });
  }
}
