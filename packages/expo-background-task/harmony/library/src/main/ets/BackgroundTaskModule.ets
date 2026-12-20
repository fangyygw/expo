import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { TaskStore } from '@expo-rnoh/expo-task-manager';

export class BackgroundTaskModule extends ExpoModule {
  public name: string = 'ExpoBackgroundTask';
  constructor(context: ExpoModuleContext) {
    super(context);
    const tasks = new TaskStore(context);
    this.methods.set('getStatusAsync', async () => canIUse('SystemCapability.ResourceSchedule.WorkScheduler') ? 2 : 1);
    this.methods.set('registerTaskAsync', (args: Object[]) => {
      const options: Record<string, Object> =
        args.length > 1 && args[1] ? (args[1] as Record<string, Object>) : {};
      return tasks.register(args[0] as string, 'expo-background-task', options);
    });
    this.methods.set('unregisterTaskAsync', (args: Object[]) => tasks.remove(args[0] as string, 'expo-background-task'));
    this.methods.set('triggerTaskWorkerForTestingAsync', async () => {
      const registered = tasks.list().filter((item) => item.taskType === 'expo-background-task');
      registered.forEach((item) => tasks.dispatchScheduled(item.taskName));
      return registered.length > 0;
    });
  }
}
