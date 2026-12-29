import { BusinessError } from '@kit.BasicServicesKit';
import { notificationManager as notifications } from '@kit.NotificationKit';
import {
  AsyncFunction,
  ExpoError,
  ExpoPermission,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';
import { NotificationStore } from './NotificationStore';

export class NotificationPermissionsModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoNotificationPermissionsModule');
      const store = new NotificationStore(this.appContext);
      AsyncFunction('getPermissionsAsync', async (): Promise<ExpoPermission> => {
        const enabled = await notifications.isNotificationEnabled();
        const asked = store.read('permissionAsked') === true;
        return new ExpoPermission(enabled, enabled || !asked, asked);
      });
      AsyncFunction('requestPermissionsAsync', async (): Promise<ExpoPermission> => {
        if (!(await notifications.isNotificationEnabled())) {
          try {
            await notifications.requestEnableNotification(this.appContext.ability);
            store.save('permissionAsked', true);
          } catch (error) {
            const code = (error as BusinessError).code;
            if (code === 1600004) {
              store.save('permissionAsked', true);
            } else {
              const message = (error as Error).message ?? '';
              throw new ExpoError(
                'ERR_NOTIFICATIONS_PERMISSION',
                'Failed to request notification permission (' + String(code) + '): ' + message
              );
            }
          }
        }
        const enabled = await notifications.isNotificationEnabled();
        return new ExpoPermission(enabled, enabled, true);
      });
    });
  }
}
