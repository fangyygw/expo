import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { NotificationStore } from './NotificationStore';

export class ChannelManager extends ExpoModule {
  public name: string = 'ExpoNotificationChannelManager';
  constructor(context: ExpoModuleContext) {
    super(context);
    const store = new NotificationStore(context);
    const prefix: string = 'Channel:';
    this.methods.set('getNotificationChannelsAsync', async () => store.all(prefix));
    this.methods.set('getNotificationChannelAsync', async (args: Object[]) => store.read(prefix + String(args[0])));
    this.methods.set('setNotificationChannelAsync', async (args: Object[]) => {
      const id = args[0] as string;
      const record = args[1] as Record<string,Object>;
      record['id'] = id;
      store.save(prefix + id,record);
      return record;
    });
    this.methods.set('deleteNotificationChannelAsync', async (args: Object[]) => {
      const key = prefix + String(args[0]);
      const present = store.read(key) !== null;
      store.save(key,null);
      return present;
    });
  }
}
