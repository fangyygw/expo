import { preferences } from '@kit.ArkData';
import { workScheduler } from '@kit.BackgroundTasksKit';
import { util } from '@kit.ArkTS';
import { AppLoader, BackgroundRuntime, PendingWork } from '@expo-rnoh/unimodules-app-loader';
import { ExpoModuleContext, ExpoError } from '@expo-rnoh/expo-modules-core';

interface WorkSchedulerError {
  code?: number;
  message?: string;
}

export class Task {
  public taskName: string;
  public taskType: string;
  public options: Record<string, Object>;
  public workId: number;

  constructor(name: string, type: string, options: Record<string, Object>, id: number) {
    this.taskName = name;
    this.taskType = type;
    this.options = options;
    this.workId = id;
  }
}

class ExecutionInfo {
  public eventId: string;
  public taskName: string;
  public appState: string;
  constructor(name: string, id: string, state: string) {
    this.appState = state;
    this.taskName = name;
    this.eventId = id;
  }
}

class TaskEvent {
  public executionInfo: ExecutionInfo;
  public data: Object | null;
  public error: string | null = null;
  constructor(name: string, data: Object | null, id: string, state: string) {
    this.executionInfo = new ExecutionInfo(name, id, state);
    this.data = data;
  }
}

export type StopService = () => Promise<void>;

class Service {
  public task: Task;
  public stop: StopService;
  constructor(task: Task, stop: StopService) {
    this.task = task;
    this.stop = stop;
  }
}

// The manager, fetch, location and notifications packages share one runtime per RN context.
class Runtime implements BackgroundRuntime {
  public loader: AppLoader;
  public prefs: preferences.Preferences;
  public services: Map<string, Service> = new Map();
  public inflight: Map<string, PendingWork> = new Map();
  public context: ExpoModuleContext;
  public observing: boolean = false;
  public generation: number = 0;
  public pending: Promise<void> = Promise.resolve();

  constructor(context: ExpoModuleContext) {
    this.context = context;
    this.loader = new AppLoader(context.ability.filesDir);
    this.prefs = preferences.getPreferencesSync(context.ability, { name: 'expo-task-manager' });
  }

  public async exclusive(op: () => Promise<void>): Promise<void> {
    const work = this.pending.then(op);
    this.pending = work.catch(() => {});
    await work;
  }

  public stored(): Task[] {
    let items: Task[] = [];
    try {
      const parsed = JSON.parse(this.prefs.getSync('tasks', '[]') as string) as Object;
      if (Array.isArray(parsed)) {
        items = parsed as Task[];
      }
    } catch {
      items = [];
    }
    items.forEach((task: Task) => {
      if (task.taskType === 'backgroundTask') task.taskType = 'expo-background-task';
    });
    return items;
  }

  public wake(): void {
    if (!this.observing) return;
    const items = this.stored();
    for (const event of this.loader.pending()) {
      if (this.inflight.has(event.eventId)) continue;
      const task = items.find((item: Task) => item.workId === event.workId && item.taskName === event.name);
      if (!task || !periodic(task.taskType)) {
        this.loader.acknowledge(event.eventId);
        continue;
      }
      this.inflight.set(event.eventId, event);
      try {
        this.context.sendModuleEvent('ExpoTaskManager', 'Expo.taskManagerTaskRegistered',
          new TaskEvent(task.taskName, null, event.eventId, this.context.appState));
      } catch (error) {
        this.inflight.delete(event.eventId);
        console.warn('Task delivery failed: ' + (error as Error).message);
      }
    }
  }

  public expire(workId: number): void {
    const task = this.stored().find((item: Task) => item.workId === workId);
    if (task?.taskType === 'expo-background-task') {
      this.context.sendModuleEvent('ExpoBackgroundTask', 'onTasksExpired', true);
    }
    this.inflight.forEach((event: PendingWork, key: string) => {
      if (event.workId === workId) this.inflight.delete(key);
    });
  }
}

function periodic(type: string): boolean {
  return type === 'expo-background-task' || type === 'backgroundFetch';
}

const runtimes: WeakMap<ExpoModuleContext, Runtime> = new WeakMap();

export class TaskStore {
  private state: Runtime;

  constructor(context: ExpoModuleContext) {
    const current = runtimes.get(context);
    this.state = current ?? new Runtime(context);
    if (!current) runtimes.set(context, this.state);
  }

  public list(): Task[] {
    const tasks = this.state.stored();
    this.state.services.forEach((service: Service) => tasks.push(service.task));
    return tasks;
  }

  public get(name: string): Task | undefined {
    return this.list().find((item: Task) => item.taskName === name);
  }

  public attach(active: boolean): void {
    const state = this.state;
    if (state.observing === active) return;
    const generation = ++state.generation;
    state.observing = active;
    if (active) {
      // Defer until all defineTask calls in the JS entry module have executed.
      setTimeout(() => {
        if (!state.observing || generation !== state.generation) return;
        for (const task of state.stored()) {
          const key = 'pending-' + task.workId;
          if (state.prefs.getSync(key, false)) {
            state.loader.enqueue(task.workId, task.taskName);
            state.prefs.deleteSync(key);
          }
        }
        state.prefs.flush().catch((err: Error) => console.warn(err.message));
        state.loader.attach(state);
      }, 0);
    } else {
      state.loader.detach(state);
      state.inflight.clear();
    }
  }

  public resume(): void {
    this.state.wake();
  }

  public finish(name: string, eventId: string): void {
    const item = this.state.inflight.get(eventId);
    if (item?.name === name) {
      this.state.loader.acknowledge(eventId);
      this.state.inflight.delete(eventId);
    }
  }

  private stopWorkSafe(info: workScheduler.WorkInfo): void {
    try {
      workScheduler.stopWork(info, true);
    } catch (error) {
      const err = error as WorkSchedulerError;
      if (err.code === 9700004) {
        return;
      }
      throw error as Error;
    }
  }

  private work(task: Task): workScheduler.WorkInfo {
    const fetch = task.taskType === 'backgroundFetch';
    const rawInterval = task.options ? task.options['minimumInterval'] : undefined;
    const period = rawInterval === undefined ? (fetch ? 1200 : 720) : (rawInterval as number);
    if (typeof period !== 'number' || !Number.isFinite(period) || period <= 0) {
      throw new ExpoError('ERR_TASK_MANAGER_INVALID_INTERVAL', 'Expected a positive minimum interval');
    }
    const millis = Math.ceil(period * (fetch ? 1000 : 60000));
    if (millis > 2147483647) throw new ExpoError('ERR_TASK_MANAGER_INVALID_INTERVAL', 'Interval too large');
    const params: Record<string, string> = { 'taskName': task.taskName };
    return {
      workId: task.workId, bundleName: this.state.context.ability.applicationInfo.name,
      abilityName: 'ExpoTaskExtension', isRepeat: true, repeatCycleTime: Math.max(7200000, millis),
      // WorkScheduler requires at least one trigger condition. Fetch requires connectivity.
      networkType: fetch ? workScheduler.NetworkType.NETWORK_TYPE_ANY : undefined,
      batteryLevel: fetch ? undefined : 1,
      isPersisted: task.options ? task.options['startOnBoot'] === true : false, parameters: params
    };
  }

  private requireType(name: string, type?: string): Task | undefined {
    if (!name || !name.trim()) throw new ExpoError('ERR_TASK_MANAGER_NAME', 'A task name is required');
    const task = this.get(name);
    if (task && type && task.taskType !== type) {
      throw new ExpoError('ERR_TASK_MANAGER_CONFLICT', 'The name is already registered for ' + task.taskType);
    }
    return task;
  }

  public async register(name: string, type: string, options: Record<string, Object>): Promise<null> {
    await this.state.exclusive(async () => {
      const tasks = this.state.stored();
      const old = this.requireType(name, type);
      const previous = tasks.reduce((max: number, item: Task) => Math.max(max, item.workId), 1000);
      const last = this.state.prefs.getSync('lastWorkId', 1000) as number;
      const id = old?.workId ?? Math.max(previous, last) + 1;
      const normalizedOptions: Record<string, Object> = options ?? {};
      const task = new Task(name, type, normalizedOptions, id);
      const info = periodic(type) ? this.work(task) : undefined;
      const next = tasks.filter((item: Task) => item.taskName !== name);
      next.push(task);
      let started = false;
      if (old && info) {
        this.stopWorkSafe(this.work(old));
      }
      try {
        if (info) {
          workScheduler.startWork(info);
          started = true;
        }
        this.state.prefs.putSync('lastWorkId', Math.max(id, last));
        this.state.prefs.putSync('tasks', JSON.stringify(next));
        await this.state.prefs.flush();
      } catch (error) {
        this.state.prefs.putSync('tasks', JSON.stringify(tasks));
        if (started && info) {
          try {
            workScheduler.stopWork(info, true);
          } catch {
            // Keep original failure when rollback stopWork fails.
          }
        }
        if (old && info) {
          try {
            workScheduler.startWork(this.work(old));
          } catch {
            // Keep original failure when rollback startWork fails.
          }
        }
        throw error as Error;
      }
    });
    return null;
  }

  // Continuous services are owned by their native subscription, not WorkScheduler.
  public async bind(name: string, type: string, options: Record<string, Object>, stop: StopService): Promise<void> {
    await this.state.exclusive(async () => {
      this.requireType(name, type);
      const old = this.state.services.get(name);
      if (old) await old.stop();
      this.state.services.set(name, new Service(new Task(name, type, options, -1), stop));
    });
  }

  public async remove(name: string, type?: string): Promise<null> {
    await this.state.exclusive(async () => {
      const old = this.requireType(name, type);
      if (!old) return;
      const service = this.state.services.get(name);
      if (service) {
        await service.stop();
        this.state.services.delete(name);
        return;
      }
      const original = this.state.stored();
      const tasks = original.filter((item: Task) => item.taskName !== name);
      if (periodic(old.taskType)) {
        this.stopWorkSafe(this.work(old));
      }
      try {
        this.state.prefs.putSync('tasks', JSON.stringify(tasks));
        await this.state.prefs.flush();
      } catch (error) {
        this.state.prefs.putSync('tasks', JSON.stringify(original));
        if (periodic(old.taskType)) {
          try {
            workScheduler.startWork(this.work(old));
          } catch {
            // Keep original failure when rollback startWork fails.
          }
        }
        throw error as Error;
      }
      for (const event of this.state.loader.pending()) {
        if (event.workId === old.workId) {
          this.state.inflight.delete(event.eventId);
          this.state.loader.acknowledge(event.eventId);
        }
      }
    });
    return null;
  }

  public dispatch(name: string, data: Object | null): void {
    this.state.context.sendModuleEvent('ExpoTaskManager', 'Expo.taskManagerTaskRegistered',
      new TaskEvent(name, data, util.generateRandomUUID(true), this.state.context.appState));
  }

  public dispatchScheduled(name: string): void {
    const task = this.get(name);
    if (!task || !periodic(task.taskType)) return;
    this.state.loader.enqueue(task.workId, task.taskName);
  }

  public destroy(): void {
    this.attach(false);
    const state = this.state;
    state.services.forEach((service: Service) => {
      service.stop().catch((error: Error) => console.warn(error.message));
    });
    state.services.clear();
    runtimes.delete(state.context);
  }
}
