import { bindStream } from './AudioStream';
import { bindRecorder } from './AudioRecorder';
import {
  AsyncFunction,
  bindPlayer,
  ExpoPermission,
  ExpoPermissions,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';
import { notificationManager } from '@kit.NotificationKit';

export class AudioModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoAudio');
      bindPlayer(this, this.appContext, false);
      bindRecorder(this.appContext);
      bindStream(this.appContext);
      AsyncFunction('requestNotificationPermissionsAsync', async (): Promise<ExpoPermission> => {
        if (!await notificationManager.isNotificationEnabled()) {
          try {
            await notificationManager.requestEnableNotification(this.appContext.ability);
          } catch (error) {
            if ((error as Error).message.length === 0) throw error as Error;
          }
        }
        return new ExpoPermission(await notificationManager.isNotificationEnabled(), false);
      });
      const permissions = new ExpoPermissions(this.appContext);
      AsyncFunction('getRecordingPermissionsAsync', async (): Promise<ExpoPermission> => {
        return permissions.check('ohos.permission.MICROPHONE');
      });
      AsyncFunction('requestRecordingPermissionsAsync', (): Promise<ExpoPermission> => {
        return permissions.request(['ohos.permission.MICROPHONE']);
      });
    });
  }
}
