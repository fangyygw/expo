import { notificationManager as notifications } from '@kit.NotificationKit';
import {
  AsyncFunction,
  ExpoPermission,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

export class NotificationPermissionsModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoNotificationPermissionsModule');
      AsyncFunction('getPermissionsAsync', async (): Promise<ExpoPermission> => {
        return new ExpoPermission(await notifications.isNotificationEnabled(), true);
      });
      AsyncFunction('requestPermissionsAsync', async (): Promise<ExpoPermission> => {
        if (!await notifications.isNotificationEnabled()) {
          try {
            await notifications.requestEnableNotification(this.appContext.ability);
          } catch (error) {
            if ((error as Error).message.length === 0) throw error as Error;
          }
        }
        return new ExpoPermission(await notifications.isNotificationEnabled(), false);
      });
    });
  }
}
