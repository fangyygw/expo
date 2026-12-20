import { BackgroundFetchResult } from 'expo-background-fetch';
import { BackgroundTaskResult } from 'expo-background-task';
import { GeofencingEventType, type LocationObject } from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { requireOptionalNativeModule } from 'expo-modules-core';
import { useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';

export const names = {
  worker: 'expo-example.worker.v1',
  fetch: 'expo-example.fetch.v1',
  location: 'expo-example.location.v1',
  fence: 'expo-example.fence.v1',
  notification: 'expo-example.notification.probe.v1',
} as const;
export const regionId = 'expo-example.zone.v1';
type Kind = keyof typeof names;
type Event = { kind: Kind; text: string };
let events: Event[] = [];
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function snapshot() {
  return events;
}
export function useTestEvents() {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
export function clearTestEvents(kind: Kind) {
  events = events.filter((item) => item.kind !== kind);
  listeners.forEach((fn) => fn());
}

// Store delivery time and app state in memory only. Never retain raw samples.
function record(kind: Kind, body: TaskManager.TaskManagerTaskBody, summary: string) {
  const detail = body.error ? '错误 ' + body.error.code : summary;
  const text = [new Date().toLocaleTimeString(), AppState.currentState, detail].join(' · ');
  events = [{ kind, text }, ...events].slice(0, 64);
  listeners.forEach((fn) => fn());
}

// Entry-point definitions do not request access or schedule any work.
TaskManager.defineTask(names.notification, async () => {});
TaskManager.defineTask(names.worker, async (body) => {
  record('worker', body, '执行完成');
  return body.error ? BackgroundTaskResult.Failed : BackgroundTaskResult.Success;
});
TaskManager.defineTask(names.fetch, async (body) => {
  record('fetch', body, '无新数据');
  return body.error ? BackgroundFetchResult.Failed : BackgroundFetchResult.NoData;
});
TaskManager.defineTask<{ locations: LocationObject[] }>(names.location, async (body) => {
  const points = body.data?.locations;
  const last = points?.[points.length - 1];
  const valid =
    Array.isArray(points) &&
    last &&
    Number.isFinite(last.timestamp) &&
    Number.isFinite(last.coords?.latitude) &&
    Number.isFinite(last.coords?.longitude);
  record(
    'location',
    body,
    valid
      ? points.length + ' 个位置，采样于 ' + new Date(last.timestamp).toLocaleTimeString()
      : '无效定位数据'
  );
});
TaskManager.defineTask<{ eventType: GeofencingEventType; region: { identifier?: string } }>(
  names.fence,
  async (body) => {
    const data = body.data;
    const transition =
      data?.eventType === GeofencingEventType.Enter
        ? '进入'
        : data?.eventType === GeofencingEventType.Exit
          ? '离开'
          : '无效方向';
    record('fence', body, data?.region?.identifier === regionId ? transition : '围栏标识不符');
  }
);

// Dedicated registration probes never touch the long-lived tasks used by manual tests.
export const registrationProbes = {
  worker: 'expo-example.probe.worker.v1',
  fetch: 'expo-example.probe.fetch.v1',
} as const;
const completed = new Map<string, TaskManager.TaskManagerTaskBodyExecutionInfo>();
TaskManager.defineTask(registrationProbes.worker, async ({ executionInfo }) => {
  completed.set(executionInfo.taskName, executionInfo);
  return BackgroundTaskResult.Success;
});
TaskManager.defineTask(registrationProbes.fetch, async ({ executionInfo }) => {
  completed.set(executionInfo.taskName, executionInfo);
  return BackgroundFetchResult.NoData;
});

export async function checkRegistration(kind: keyof typeof registrationProbes) {
  const name = registrationProbes[kind];
  const api =
    kind === 'worker' ? require('expo-background-task') : require('expo-background-fetch');
  if (!TaskManager.isTaskDefined(name)) throw new Error('测试任务未在入口定义');
  if (await TaskManager.isTaskRegisteredAsync(name)) {
    await api.unregisterTaskAsync(name);
  }
  const minimumInterval = kind === 'worker' ? 120 : 7200;
  const isHarmony = String(Platform.OS) === 'harmony';
  const expectedTaskTypes =
    kind === 'worker' ? ['expo-background-task', 'backgroundTask'] : ['backgroundFetch'];
  let taskType = '';
  try {
    if (isHarmony) {
      let rejected = false;
      try {
        await api.registerTaskAsync(name, { minimumInterval: -1 });
      } catch {
        rejected = true;
      }
      if (!rejected || (await TaskManager.isTaskRegisteredAsync(name)))
        throw new Error('无效间隔没有被拒绝');
    }
    await api.registerTaskAsync(name, { minimumInterval });
    await api.registerTaskAsync(name, { minimumInterval });
    const matching = (await TaskManager.getRegisteredTasksAsync()).filter(
      (task) => task.taskName === name
    );
    const config = await TaskManager.getTaskOptionsAsync<{ minimumInterval: number }>(name);
    taskType = matching[0]?.taskType ?? '';
    if (
      matching.length !== 1 ||
      config?.minimumInterval !== minimumInterval ||
      !expectedTaskTypes.includes(taskType)
    )
      throw new Error('重复注册产生了错误配置');
    if (isHarmony) {
      const probe = requireOptionalNativeModule<{
        deliverTestWork(id: number, name: string): Promise<string>;
        isWorkPending(eventId: string): boolean;
      }>('ExpoExampleContracts');
      if (!probe) throw new Error('ExpoExampleContracts 原生探针未注册');
      const id = (matching[0] as TaskManager.TaskManagerTask & { workId: number }).workId;
      completed.delete(name);
      const eventId = await probe.deliverTestWork(id, name);
      const until = Date.now() + 3500;
      while (probe.isWorkPending(eventId) && Date.now() < until)
        await new Promise((resolve) => setTimeout(resolve, 50));
      const info = completed.get(name);
      if (info?.eventId !== eventId || info.appState !== 'active' || probe.isWorkPending(eventId))
        throw new Error('未收到匹配的前台任务投递与完成回执');
    }
  } finally {
    completed.delete(name);
    if (await TaskManager.isTaskRegisteredAsync(name)) await api.unregisterTaskAsync(name);
  }
  if (await TaskManager.isTaskRegisteredAsync(name)) throw new Error('测试任务未清理');
  return isHarmony
    ? '非法间隔、重复注册、前台事件、回执和注销通过。由测试扩展投递，未等待系统周期唤醒。'
    : `任务注册、重复注册去重（matching=1）、taskType（${taskType}）、minimumInterval（${minimumInterval}）及注销清理通过（当前平台未包含前台模拟投递探针）。`;
}
