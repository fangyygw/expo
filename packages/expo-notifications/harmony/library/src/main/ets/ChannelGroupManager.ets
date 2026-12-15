import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { NotificationStore } from './NotificationStore';

export class ChannelGroupManager extends ExpoModule {
  public name: string = 'ExpoNotificationChannelGroupManager';
  constructor(context: ExpoModuleContext) {
    super(context);
    const store = new NotificationStore(context);
    const prefix: string = 'ChannelGroup:';
    this.methods.set('getNotificationChannelGroupsAsync', async () => store.all(prefix));
    this.methods.set('getNotificationChannelGroupAsync', async (args: Object[]) => store.read(prefix + String(args[0])));
    this.methods.set('setNotificationChannelGroupAsync', async (args: Object[]) => {
      const id = args[0] as string;
      const record = args[1] as Record<string,Object>;
      record['id'] = id;
      store.save(prefix + id,record);
      return record;
    });
    this.methods.set('deleteNotificationChannelGroupAsync', async (args: Object[]) => {
      const key = prefix + String(args[0]);
      const present = store.read(key) !== null;
      store.save(key,null);
      return present;
    });
  }
}
