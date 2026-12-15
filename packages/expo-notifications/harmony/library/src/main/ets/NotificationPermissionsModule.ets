import { notificationManager as notifications } from '@kit.NotificationKit';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { ExpoPermission } from '@expo-rnoh/expo-modules-core';

export class NotificationPermissionsModule extends ExpoModule {
  public name: string = 'ExpoNotificationPermissionsModule';
  constructor(context: ExpoModuleContext) {
    super(context);
    this.methods.set('getPermissionsAsync', async () => new ExpoPermission(await notifications.isNotificationEnabled(),true));
    this.methods.set('requestPermissionsAsync', async () => {
      if (!await notifications.isNotificationEnabled()) {
        try {
          await notifications.requestEnableNotification(context.ability);
        } catch (error) {
          if ((error as Error).message.length === 0) throw error as Error;
        }
      }
      return new ExpoPermission(await notifications.isNotificationEnabled(),false);
    });
  }
}
