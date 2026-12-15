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
      if (!Number.isFinite(interval) || interval <= 0 || interval * 1000 > 2147483647) {
        throw new ExpoError('ERR_TASK_MANAGER_INVALID_INTERVAL', 'Expected a positive interval in seconds');
      }
      this.seconds = interval;
      for (const task of tasks.list()) {
        if (task.taskType === 'backgroundFetch') {
          task.options['minimumInterval'] = this.seconds;
          await tasks.register(task.taskName, task.taskType, task.options);
        }
      }
      return null;
    });
    this.methods.set('registerTaskAsync', (args: Object[]) => {
      const options = args[1] as Record<string,Object>;
      options['minimumInterval'] = options['minimumInterval'] ?? this.seconds;
      return tasks.register(args[0] as string, 'backgroundFetch', options);
    });
    this.methods.set('unregisterTaskAsync', (args: Object[]) => tasks.remove(args[0] as string, 'backgroundFetch'));
  }
}
