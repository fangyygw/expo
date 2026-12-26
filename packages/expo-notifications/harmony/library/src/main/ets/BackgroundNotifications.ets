import { drainExpoPush } from './PushManager';
import {
  AsyncFunction,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';
import { TaskStore } from '@expo-rnoh/expo-task-manager';

export class BackgroundNotifications extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoBackgroundNotificationTasksModule');
      const store = new TaskStore(this.appContext);
      AsyncFunction('registerTaskAsync', (args: Object[]): Promise<null> => {
        return store.register(args[0] as string, 'remoteNotification', {}).then((): null => {
          drainExpoPush(this.appContext);
          return null;
        });
      });
      AsyncFunction('unregisterTaskAsync', (args: Object[]): Promise<null> => {
        return store.remove(args[0] as string, 'remoteNotification');
      });
    });
  }
}
