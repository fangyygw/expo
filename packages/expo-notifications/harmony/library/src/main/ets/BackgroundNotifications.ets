import { drainExpoPush } from './PushManager';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { TaskStore } from '@expo-rnoh/expo-task-manager';

export class BackgroundNotifications extends ExpoModule {
  public name: string = 'ExpoBackgroundNotificationTasksModule';
  constructor(context: ExpoModuleContext) {
    super(context);
    const store = new TaskStore(context);
    this.methods.set('registerTaskAsync', (args: Object[]) => store.register(args[0] as string,'remoteNotification',{}).then((): null => { drainExpoPush(context); return null; }));
    this.methods.set('unregisterTaskAsync', (args: Object[]) => store.remove(args[0] as string, 'remoteNotification'));
  }
}
