import { notificationManager as notifications } from '@kit.NotificationKit';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { NotificationStore } from './NotificationStore';

export class BadgeModule extends ExpoModule {
  public name: string = 'ExpoBadgeModule';
  constructor(context: ExpoModuleContext) {
    super(context);
    const store = new NotificationStore(context);
    this.methods.set('getBadgeCountAsync', async () => store.read('badge') ?? 0);
    this.methods.set('setBadgeCountAsync', async (args: Object[]) => {
      const value = Math.max(0,Math.floor(args[0] as number));
      await notifications.setBadgeNumber(value);
      store.save('badge',value);
      return true;
    });
  }
}
