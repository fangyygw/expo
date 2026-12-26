import * as swiftUiModifiers from '@expo/ui/swift-ui/modifiers';
import { widgets } from '../validation/harmonyExtras';
import type * as widgetRuntime from 'expo-widgets/build/widgetRuntime';
import type { WidgetEnvironment, WidgetNode } from 'expo-widgets/build/widgetRuntime';
import { requireOptionalNativeModule } from 'expo-modules-core';
import * as Widgets from 'expo-widgets';
import { Platform } from 'react-native';
import { CaseConditionError } from '../registry';
import {
  renderSampleCounterWidget,
  sampleCounterWidgetSource,
  type SampleWidgetProps,
} from './SampleCounterWidget';

export type HarmonyWidgetsNativeModule = {
  widgetsDirectory?: string;
  Widget?: unknown;
  LiveActivityFactory?: unknown;
  reloadAllWidgets?: () => void;
  takePendingInteractions?: () => unknown[];
  debugFormIdsCount?: () => number;
  debugFormRecords?: () => string;
  simulateUserInteraction?: (source: string, target: string) => void;
  simulatePushToStartToken?: (token: string) => void;
};

export type FormRecordInfo = {
  formId: string;
  widgetName: string;
  dimension?: number;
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

let cachedRenderFn: widgetRuntime.WidgetFunction<SampleWidgetProps, WidgetEnvironment> | null = null;

export function getSampleRenderFunction(): widgetRuntime.WidgetFunction<SampleWidgetProps, WidgetEnvironment> {
  if (cachedRenderFn === null) {
    if (typeof sampleCounterWidgetSource === 'function') {
      const classified = widgets().classifyLayout(sampleCounterWidgetSource);
      assertCondition(
        classified.kind === 'component' && typeof classified.source === 'string',
        `SampleCounterWidget 未被识别为组件布局（kind=${classified.kind}）。`
      );
      cachedRenderFn = widgets().reviveWidgetFunction<SampleWidgetProps, WidgetEnvironment>(
        classified.source,
        swiftUiModifiers as unknown as Record<string, widgetRuntime.ModifierFactory>
      );
    } else {
      cachedRenderFn = renderSampleCounterWidget;
    }
  }
  return cachedRenderFn;
}

export function renderSampleTree(
  props: SampleWidgetProps,
  family: string = 'systemMedium',
  colorScheme: string = 'light'
): WidgetNode {
  return widgets().renderWidgetTree(
    getSampleRenderFunction(),
    props,
    widgets().environmentFor(Date.now(), family, colorScheme)
  );
}

export function collectNodeTypes(node: WidgetNode | WidgetNode[] | string | undefined, out: string[]): void {
  if (node === undefined) return;
  if (Array.isArray(node)) {
    for (const item of node) collectNodeTypes(item, out);
    return;
  }
  if (typeof node === 'string') {
    out.push('#text');
    return;
  }
  out.push(node.type);
  const children = node.props?.children;
  if (Array.isArray(children)) {
    for (const child of children) {
      if (typeof child === 'object' && child !== null && 'type' in child) {
        collectNodeTypes(child as WidgetNode, out);
      } else if (typeof child === 'string') {
        collectNodeTypes(child, out);
      }
    }
  }
}

export function findNodesByType(node: WidgetNode | undefined, type: string, out: WidgetNode[]): void {
  if (node === undefined) return;
  if (node.type === type) out.push(node);
  const children = node.props?.children;
  if (Array.isArray(children)) {
    for (const child of children) {
      if (typeof child === 'object' && child !== null && 'type' in child) {
        findNodesByType(child as WidgetNode, type, out);
      }
    }
  }
}

export function collectNodeTexts(node: WidgetNode | undefined, out: string[]): void {
  if (node === undefined) return;
  const children = node.props?.children;
  if (node.type === 'TextView' && Array.isArray(children)) {
    for (const child of children) {
      if (typeof child === 'string') out.push(child);
      else if (typeof child === 'object' && child !== null && 'type' in child) {
        collectNodeTexts(child as WidgetNode, out);
      }
    }
    return;
  }
  if (Array.isArray(children)) {
    for (const child of children) {
      if (typeof child === 'object' && child !== null && 'type' in child) {
        collectNodeTexts(child as WidgetNode, out);
      }
    }
  }
}

export function readDebugFormRecords(nativeModule: HarmonyWidgetsNativeModule): FormRecordInfo[] {
  if (typeof nativeModule.debugFormRecords !== 'function') {
    return [];
  }
  const raw = nativeModule.debugFormRecords();
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const records: FormRecordInfo[] = [];
    for (const item of parsed) {
      if (Array.isArray(item) && typeof item[0] === 'string' && typeof item[1] === 'string') {
        records.push({
          formId: item[0],
          widgetName: item[1],
          dimension: typeof item[2] === 'number' ? item[2] : undefined,
        });
      } else if (
        typeof item === 'object' &&
        item !== null &&
        typeof (item as Record<string, unknown>).formId === 'string' &&
        typeof (item as Record<string, unknown>).widgetName === 'string'
      ) {
        const obj = item as Record<string, unknown>;
        records.push({
          formId: obj.formId as string,
          widgetName: obj.widgetName as string,
          dimension: typeof obj.dimension === 'number' ? obj.dimension : undefined,
        });
      }
    }
    return records;
  } catch (_error) {
    return [];
  }
}
