import {
  AsyncFunction,
  ExpoError,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';
import { TaskStore } from '@expo-rnoh/expo-task-manager';

export class BackgroundFetchModule extends Module {
  private seconds: number = 1200;

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoBackgroundFetch');
      const tasks = new TaskStore(this.appContext);
      AsyncFunction('getStatusAsync', async (): Promise<number> => {
        return canIUse('SystemCapability.ResourceSchedule.WorkScheduler') ? 3 : 2;
      });
      AsyncFunction('setMinimumIntervalAsync', async (args: Object[]): Promise<null> => {
        const interval = args[0] as number;
        if (
          typeof interval !== 'number' ||
          !Number.isFinite(interval) ||
          interval <= 0 ||
          interval * 1000 > 2147483647
        ) {
          throw new ExpoError('ERR_TASK_MANAGER_INVALID_INTERVAL', 'Expected a positive interval in seconds');
        }
        this.seconds = interval;
        for (const task of tasks.list()) {
          if (task.taskType === 'backgroundFetch') {
            const updated: Record<string, Object> = {};
            const keys = Object.keys(task.options);
            for (let i = 0; i < keys.length; i++) {
              const key = keys[i];
              updated[key] = task.options[key];
            }
            updated['minimumInterval'] = this.seconds;
            await tasks.register(task.taskName, task.taskType, updated);
          }
        }
        return null;
      });
      AsyncFunction('registerTaskAsync', (args: Object[]): Promise<null> => {
        const raw: Record<string, Object> =
          args.length > 1 && args[1] ? (args[1] as Record<string, Object>) : {};
        const options: Record<string, Object> = {};
        const keys = Object.keys(raw);
        for (let i = 0; i < keys.length; i++) {
          const key = keys[i];
          options[key] = raw[key];
        }
        if (options['minimumInterval'] === undefined) {
          options['minimumInterval'] = this.seconds;
        }
        return tasks.register(args[0] as string, 'backgroundFetch', options);
      });
      AsyncFunction('unregisterTaskAsync', (args: Object[]): Promise<null> => {
        return tasks.remove(args[0] as string, 'backgroundFetch');
      });
    });
  }
}
