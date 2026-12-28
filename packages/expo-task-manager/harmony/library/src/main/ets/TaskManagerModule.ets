import {
  AsyncFunction,
  Constant,
  Events,
  ExpoModuleContext,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnAppEntersForeground,
  OnDestroy,
  OnStartObserving,
  OnStopObserving
} from '@expo-rnoh/expo-modules-core';
import { TaskStore } from './TaskStore';

const TASK_EVENT_NAME: string = 'Expo.taskManagerTaskRegistered';

export class TaskManagerModule extends Module {
  private tasks: TaskStore;

  constructor(context: ExpoModuleContext) {
    super(context);
    this.tasks = new TaskStore(context);
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      const context = this.appContext;
      Name('ExpoTaskManager');
      Constant('EVENT_NAME', (): string => TASK_EVENT_NAME);
      Events(TASK_EVENT_NAME);
      AsyncFunction('isAvailableAsync', async (): Promise<boolean> => {
        return canIUse('SystemCapability.ResourceSchedule.WorkScheduler');
      });
      AsyncFunction('getRegisteredTasksAsync', async () => this.tasks.list());
      AsyncFunction('isTaskRegisteredAsync', async (args: Object[]): Promise<boolean> => {
        return !!this.tasks.get(args[0] as string);
      });
      AsyncFunction('getTaskOptionsAsync', async (args: Object[]) => {
        return this.tasks.get(args[0] as string)?.options ?? null;
      });
      AsyncFunction('unregisterTaskAsync', (args: Object[]) => this.tasks.remove(args[0] as string));
      AsyncFunction('unregisterAllTasksAsync', async (): Promise<null> => {
        for (const task of this.tasks.list()) {
          await this.tasks.remove(task.taskName);
        }
        return null;
      });
      AsyncFunction('notifyTaskFinishedAsync', async (args: Object[]): Promise<null> => {
        const result: Record<string, Object> =
          args.length > 1 && args[1] ? (args[1] as Record<string, Object>) : {};
        const eventId = result['eventId'];
        if (typeof eventId === 'string') {
          this.tasks.finish(args[0] as string, eventId);
        }
        context.sendModuleEvent('ExpoTaskManager', 'taskFinished', result);
        return null;
      });
      OnStartObserving(TASK_EVENT_NAME, () => {
        this.tasks.attach(true);
      });
      OnStopObserving(TASK_EVENT_NAME, () => {
        this.tasks.attach(false);
      });
      OnAppEntersForeground(() => {
        this.tasks.resume();
      });
      OnDestroy(() => {
        this.tasks.destroy();
      });
    });
  }
}
