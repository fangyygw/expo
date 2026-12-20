import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { TaskStore } from './TaskStore';

export class TaskManagerModule extends ExpoModule {
  public name: string = 'ExpoTaskManager';
  private tasks: TaskStore;
  constructor(context: ExpoModuleContext) {
    super(context);
    this.tasks = new TaskStore(context);
    this.constants['EVENT_NAME'] = 'Expo.taskManagerTaskRegistered';
    this.methods.set('isAvailableAsync', async () => canIUse('SystemCapability.ResourceSchedule.WorkScheduler'));
    this.methods.set('getRegisteredTasksAsync', async () => this.tasks.list());
    this.methods.set('isTaskRegisteredAsync', async (args: Object[]) => !!this.tasks.get(args[0] as string));
    this.methods.set('getTaskOptionsAsync', async (args: Object[]) => this.tasks.get(args[0] as string)?.options ?? null);
    this.methods.set('unregisterTaskAsync', (args: Object[]) => this.tasks.remove(args[0] as string));
    this.methods.set('unregisterAllTasksAsync', async (): Promise<null> => {
      for (const task of this.tasks.list()) await this.tasks.remove(task.taskName);
      return null;
    });
    this.methods.set('notifyTaskFinishedAsync', async (args: Object[]): Promise<null> => {
      const result: Record<string, Object> =
        args.length > 1 && args[1] ? (args[1] as Record<string, Object>) : {};
      const eventId = result['eventId'];
      if (typeof eventId === 'string') {
        this.tasks.finish(args[0] as string, eventId);
      }
      this.context.emit('expo:ExpoTaskManager:taskFinished', result);
      return null;
    });
  }

  public override observe(event: string, active: boolean): void {
    if (event === this.constants['EVENT_NAME']) {
      this.tasks.attach(active);
    }
  }
  public override onAppStateChange(state: string): void {
    if (state === 'active') this.tasks.resume();
  }
  public override destroy(): void {
    this.tasks.destroy();
  }
}
