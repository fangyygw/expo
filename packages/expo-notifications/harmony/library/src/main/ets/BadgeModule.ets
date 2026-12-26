import { notificationManager as notifications } from '@kit.NotificationKit';
import {
  AsyncFunction,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';
import { NotificationStore } from './NotificationStore';

export class BadgeModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoBadgeModule');
      const store = new NotificationStore(this.appContext);
      AsyncFunction('getBadgeCountAsync', async (): Promise<Object> => {
        return store.read('badge') ?? 0;
      });
      AsyncFunction('setBadgeCountAsync', async (args: Object[]): Promise<boolean> => {
        const value = Math.max(0, Math.floor(args[0] as number));
        await notifications.setBadgeNumber(value);
        store.save('badge', value);
        return true;
      });
    });
  }
}
