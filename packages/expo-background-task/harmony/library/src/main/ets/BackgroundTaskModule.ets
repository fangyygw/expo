import {
  AsyncFunction,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';
import { TaskStore } from '@expo-rnoh/expo-task-manager';

export class BackgroundTaskModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoBackgroundTask');
      const tasks = new TaskStore(this.appContext);
      AsyncFunction('getStatusAsync', async (): Promise<number> => {
        return canIUse('SystemCapability.ResourceSchedule.WorkScheduler') ? 2 : 1;
      });
      AsyncFunction('registerTaskAsync', (args: Object[]): Promise<null> => {
        const options: Record<string, Object> =
          args.length > 1 && args[1] ? (args[1] as Record<string, Object>) : {};
        return tasks.register(args[0] as string, 'expo-background-task', options);
      });
      AsyncFunction('unregisterTaskAsync', (args: Object[]): Promise<null> => {
        return tasks.remove(args[0] as string, 'expo-background-task');
      });
      AsyncFunction('triggerTaskWorkerForTestingAsync', async (): Promise<boolean> => {
        const registered = tasks.list().filter((item) => item.taskType === 'expo-background-task');
        registered.forEach((item) => tasks.dispatchScheduled(item.taskName));
        return registered.length > 0;
      });
    });
  }
}
