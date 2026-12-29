import {
  AsyncFunction,
  Events,
  ExpoError,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnDestroy,
} from '@expo-rnoh/expo-modules-core';
import { HandlingRecord, NotificationBehavior, NotificationStore } from './NotificationStore';

export class NotificationHandler extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoNotificationsHandlerModule');
      Events('onHandleNotification', 'onHandleNotificationTimeout');
      const store = new NotificationStore(this.appContext);
      AsyncFunction('handleNotificationAsync', async (args: Object[]): Promise<null> => {
        const id = String(args[0]);
        const emptyBehavior: NotificationBehavior = {};
        const behavior = (args.length > 1 && args[1] !== undefined)
          ? (args[1] as NotificationBehavior)
          : emptyBehavior;
        const key = 'handling:' + id;
        store.clearHandlingTimer(id);
        const record = store.read(key) as HandlingRecord | null;
        if (record === null) {
          throw new ExpoError('ERR_NOTIFICATION_TIMEOUT', 'Notification handling deadline has elapsed');
        }
        store.save(key, null);
        if (behavior.shouldShowBanner === true || behavior.shouldShowList === true || behavior.shouldShowAlert === true) {
          await store.publish(record.item, behavior);
        } else if (behavior.shouldSetBadge === true) {
          await store.applySilentBadge(record.item);
        }
        return null;
      });
      OnDestroy(() => {
        store.clearAllHandlingTimers();
        const keys = store.keys('handling:');
        for (let i = 0; i < keys.length; i++) {
          store.save(keys[i], null);
        }
      });
    });
  }
}
