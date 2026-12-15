import { BackgroundFetchResult } from 'expo-background-fetch';
import { BackgroundTaskResult } from 'expo-background-task';
import { GeofencingEventType, type LocationObject } from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

export const names = {
  worker: 'expo-example.worker.v1',
  fetch: 'expo-example.fetch.v1',
  location: 'expo-example.location.v1',
  fence: 'expo-example.fence.v1',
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
