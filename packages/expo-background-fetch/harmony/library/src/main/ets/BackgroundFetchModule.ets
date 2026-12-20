import { ExpoError, ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { TaskStore } from '@expo-rnoh/expo-task-manager';

export class BackgroundFetchModule extends ExpoModule {
  public name: string = 'ExpoBackgroundFetch';
  private seconds: number = 1200;

  constructor(context: ExpoModuleContext) {
    super(context);
    const tasks = new TaskStore(context);
    this.methods.set('getStatusAsync', async () => canIUse('SystemCapability.ResourceSchedule.WorkScheduler') ? 3 : 2);
    this.methods.set('setMinimumIntervalAsync', async (args: Object[]): Promise<null> => {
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
    this.methods.set('registerTaskAsync', (args: Object[]) => {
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
    this.methods.set('unregisterTaskAsync', (args: Object[]) => tasks.remove(args[0] as string, 'backgroundFetch'));
  }
}
