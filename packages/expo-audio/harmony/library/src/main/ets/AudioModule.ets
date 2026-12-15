import { bindStream } from './AudioStream';
import { bindRecorder } from './AudioRecorder';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { bindPlayer } from '@expo-rnoh/expo-modules-core';
import { notificationManager } from '@kit.NotificationKit';
import { ExpoPermission, ExpoPermissions } from '@expo-rnoh/expo-modules-core';

export class AudioModule extends ExpoModule {
  public name: string = 'ExpoAudio';
  constructor(context: ExpoModuleContext) {
    super(context);
    bindPlayer(this, context, false);
    bindRecorder(this, context);
    bindStream(this, context);
    this.methods.set('requestNotificationPermissionsAsync', async (): Promise<ExpoPermission> => {
      if (!await notificationManager.isNotificationEnabled()) {
        try {
          await notificationManager.requestEnableNotification(context.ability);
        } catch (error) {
          if ((error as Error).message.length === 0) throw error as Error;
        }
      }
      return new ExpoPermission(await notificationManager.isNotificationEnabled(), false);
    });
    const permissions = new ExpoPermissions(context);
    this.methods.set('getRecordingPermissionsAsync', async () => permissions.check('ohos.permission.MICROPHONE'));
    this.methods.set('requestRecordingPermissionsAsync', () => permissions.request(['ohos.permission.MICROPHONE']));
  }
}
