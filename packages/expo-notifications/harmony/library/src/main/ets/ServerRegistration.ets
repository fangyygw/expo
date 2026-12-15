import { util } from '@kit.ArkTS';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { NotificationStore } from './NotificationStore';

export class ServerRegistration extends ExpoModule {
  public name: string = 'NotificationsServerRegistrationModule';
  constructor(context: ExpoModuleContext) {
    super(context);
    const store = new NotificationStore(context);
    this.methods.set('getInstallationIdAsync', async () => {
      const id = store.read('installation') ?? util.generateRandomUUID(true);
      store.save('installation',id);
      return id;
    });
    this.methods.set('getRegistrationInfoAsync', async () => store.read('registration'));
    this.methods.set('setRegistrationInfoAsync', async (args: Object[]): Promise<null> => {
      store.save('registration',args[0]);
      return null;
    });
  }
}
