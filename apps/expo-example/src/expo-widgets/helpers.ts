import { requireOptionalNativeModule } from 'expo-modules-core';
import * as Widgets from 'expo-widgets';
import { Platform } from 'react-native';
import { CaseConditionError } from '../registry';
import type { SampleWidgetProps } from './SampleCounterWidget';

export type HarmonyWidgetsNativeModule = {
  widgetsDirectory?: string;
  Widget?: unknown;
  LiveActivityFactory?: unknown;
  reloadAllWidgets?: () => void;
  readTimeline?: (name: string) => string;
  takePendingInteractions?: () => unknown[];
  simulateUserInteraction?: (source: string, target: string) => void;
  simulatePushToStartToken?: (token: string) => void;
};

export type HarmonyRenderedDisplay = {
  title: string;
  subtitle: string;
  buttons: { label: string; target: string }[];
};

export type HarmonyRenderedTimelineEntry = {
  timestamp: number;
  props: Record<string, unknown>;
  display?: HarmonyRenderedDisplay;
  variants?: Record<string, HarmonyRenderedDisplay>;
};

export const BASE_WIDGET_PROPS: SampleWidgetProps = {
  count: 1,
  note: '初始快照',
  logoPath: '',
};

export const TIMELINE_WIDGET_NAME = 'example-timeline-persist';
export const JSON_TREE_LAYOUT = JSON.stringify({
  root: {
    type: 'column',
    children: [
      { type: 'text', props: { text: 'JSON 树卡片 {{label}}' } },
    ],
  },
});

export const PERSIST_TIMELINE_BASE = 1760000000000;
export const PERSIST_TIMELINE_ENTRIES = [
  { date: new Date(PERSIST_TIMELINE_BASE - 60_000), props: { stage: 'past', seq: 1 } },
  { date: new Date(PERSIST_TIMELINE_BASE), props: { stage: 'now', seq: 2 } },
  { date: new Date(PERSIST_TIMELINE_BASE + 6 * 60_000), props: { stage: 'future', seq: 3 } },
] as const;

export const SAMPLE_LOGO_PNG_BASE64
  = 'iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAcklEQVR42u2XyQ0AIAgELYf+67EXbIBEkGtj2MT3TLyAtSbG8CVt4DQRdiYFvonEFSqhhWplSuEuiSj4s0QkXJIoh5skWgWiz958FzLhql0YgRGAEmh5hvMTQhQjiHLc3pBAtGQQTSlEWw4xmMCMZt/mAM153TubH9NYAAAAAElFTkSuQmCC';

export function getWidgetsNativeModule(): HarmonyWidgetsNativeModule | null {
  return requireOptionalNativeModule<HarmonyWidgetsNativeModule>('ExpoWidgets');
}

export function assertCondition(condition: boolean, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

export function assertWidgetsRuntimeReady(): HarmonyWidgetsNativeModule {
  if (Platform.OS === 'android') {
    throw new CaseConditionError('expo-widgets 在 Android 平台为上游空桩（WidgetStub），Android 不支持该模块。');
  }
  const nativeModule = getWidgetsNativeModule();
  assertCondition(nativeModule !== null, '未检测到 ExpoWidgets 原生模块。');
  if (Platform.OS === 'ios') {
    if (!Widgets.widgetsDirectory) {
      throw new CaseConditionError(
        'iOS 端 expo-widgets 需在 app.json 配置 expo-widgets 插件与 Apple App Group（ExpoWidgetsAppGroupIdentifier）共享容器后才能读写时间线。'
      );
    }
    return nativeModule;
  }
  assertCondition(
    typeof Widgets.widgetsDirectory === 'string' && Widgets.widgetsDirectory.length > 0,
    'widgetsDirectory 为空串，expo-widgets 的 Harmony overlay 未生效（落入上游 stub）。'
  );
  return nativeModule;
}

export function asHarmonyTimelineEntry(entry: unknown): HarmonyRenderedTimelineEntry | null {
  if (!entry || typeof entry !== 'object') {
    return null;
  }
  return entry as HarmonyRenderedTimelineEntry;
}

export function readHarmonyTimeline(name: string): HarmonyRenderedTimelineEntry[] {
  const raw = getWidgetsNativeModule()?.readTimeline?.(name);
  if (typeof raw !== 'string' || raw.length === 0) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HarmonyRenderedTimelineEntry[]) : [];
  } catch {
    return [];
  }
}

export function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) {
    return false;
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((item, index) => deepEqual(item, b[index]));
  }
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const leftKeys = Object.keys(left);
  const rightKeys = Object.keys(right);
  if (leftKeys.length !== rightKeys.length) return false;
  return leftKeys.every(key => Object.prototype.hasOwnProperty.call(right, key) && deepEqual(left[key], right[key]));
}

export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
