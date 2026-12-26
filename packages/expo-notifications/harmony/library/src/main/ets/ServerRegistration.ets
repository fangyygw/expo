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
        const id = store.read('installation') ?? util.generateRandomUUID(true);
        store.save('installation', id);
        return id;
      });
      AsyncFunction('getRegistrationInfoAsync', async (): Promise<Object | null> => {
        return store.read('registration');
      });
      AsyncFunction('setRegistrationInfoAsync', async (args: Object[]): Promise<null> => {
        store.save('registration', args[0]);
        return null;
      });
    });
  }
}
