import {
  AsyncFunction,
  Events,
  ExpoError,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';
import { NotificationStore, Notice } from './NotificationStore';

export class NotificationHandler extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoNotificationsHandlerModule');
      Events('onHandleNotification', 'onHandleNotificationTimeout');
      const store = new NotificationStore(this.appContext);
      AsyncFunction('handleNotificationAsync', async (args: Object[]): Promise<null> => {
        const behavior = args[1] as Record<string, boolean>;
        const key = 'handling:' + String(args[0]);
        const item = store.read(key) as Notice | null;
        if (!item) throw new ExpoError('ERR_NOTIFICATION_TIMEOUT', 'Notification handling deadline has elapsed');
        store.save(key, null);
        if ((behavior['shouldShowBanner'] || behavior['shouldShowList'] || behavior['shouldShowAlert'])) {
          await store.publish(item);
        }
        return null;
      });
    });
  }
}
