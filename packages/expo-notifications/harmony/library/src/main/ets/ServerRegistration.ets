import { util } from '@kit.ArkTS';
import {
  AsyncFunction,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';
import { NotificationStore } from './NotificationStore';

export class ServerRegistration extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('NotificationsServerRegistrationModule');
      const store = new NotificationStore(this.appContext);
      AsyncFunction('getInstallationIdAsync', async (): Promise<Object> => {
        const existing = store.read('installation');
        if (existing !== null) {
          return existing;
        }
        const id = util.generateRandomUUID(true);
        store.save('installation', id);
        return id;
      });
      AsyncFunction('getRegistrationInfoAsync', async (): Promise<Object | null> => {
        return store.read('registration');
      });
      AsyncFunction('setRegistrationInfoAsync', async (args: Object[]): Promise<null> => {
        const value: Object | null = args.length > 0 && args[0] !== undefined ? args[0] : null;
        store.save('registration', value);
        return null;
      });
    });
  }
}
