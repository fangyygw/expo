import { requireNativeModule } from 'expo-modules-core';
import { AppState } from 'react-native';
import {
  classifyLayout,
  reviveWidgetFunction,
  renderWidgetTree,
  environmentFor,
  type WidgetNode,
} from './widgetRuntime';
import type { ExpoTimelineEntry, UserInteractionEvent } from './Widgets.types';

type NativeWidgetBase = {
  new (name: string): {
    reload(): void;
    storeTimeline(payload: string): void;
    readTimeline(): string;
  };
};

type NativeWidgetsModule = {
  Widget: NativeWidgetBase;
  LiveActivityFactory: new (name: string, layout: string) => object;
  reloadAllWidgets(): void;
  takePendingInteractions(names: string[]): UserInteractionEvent[];
  addListener(event: string, listener: (...args: any[]) => void): { remove(): void };
  emit(event: string, payload: unknown): void;
};

const native = requireNativeModule<NativeWidgetsModule>('ExpoWidgets');
const active = new Map<string, Widget>();

class Widget extends native.Widget {
  private layout: ReturnType<typeof classifyLayout>;
  private callbacks = new Map<string, () => object | void>();
  private entries: ExpoTimelineEntry[] = [];
  private name: string;

  constructor(name: string, source: unknown) {
    if (!name || !/^[\w.-]+$/.test(name) || name.includes('..')) {
      throw new TypeError('Invalid widget name');
    }
    const layout = classifyLayout(source);
    super(name);
    this.name = name;
    this.layout = layout;
    try {
      const parsed = JSON.parse(super.readTimeline());
      this.entries = Array.isArray(parsed) ? parsed : [];
    } catch {
      this.entries = [];
    }
    this.refresh();
    active.set(name, this);
    // Widget definitions can load lazily, after the first AppState notification.
    setTimeout(receive, 0);
  }

  private render(
    entry: ExpoTimelineEntry,
    events: boolean,
    family = 'systemMedium',
    scheme = 'light'
  ) {
    const display: {
      title: string;
      subtitle: string;
      textColor?: string;
      buttons: { label: string; target: string }[];
    } = { title: '', subtitle: '', buttons: [] };
    const texts: string[] = [];
    const safeProps =
      entry.props && typeof entry.props === 'object' ? (entry.props as Record<string, unknown>) : {};
    const collectStrings = (node: WidgetNode | string): string => {
      if (typeof node === 'string') return node;
      const kids = Array.isArray(node.props.children) ? (node.props.children as (WidgetNode | string)[]) : [];
      return kids.map(collectStrings).join('');
    };
    const walk = (node: WidgetNode) => {
      const modifiers = Array.isArray(node.props.modifiers)
        ? (node.props.modifiers as Record<string, any>[])
        : [];
      for (const mod of modifiers) {
        if (mod && mod.$type === 'foregroundStyle' && !display.textColor) {
          const style = mod.style;
          if (typeof style === 'string') {
            display.textColor = style;
          } else if (style && typeof style === 'object' && style.type === 'color' && typeof style.color === 'string') {
            display.textColor = style.color;
          }
        }
      }
      const children = Array.isArray(node.props.children) ? (node.props.children as (WidgetNode | string)[]) : [];
      if (node.type === 'TextView') {
        texts.push(children.filter((item) => typeof item === 'string').join(''));
      }
      if (node.type === 'Button') {
        const target = String(node.props.target);
        const childLabel = children.map(collectStrings).join('').trim();
        display.buttons.push({ label: String(node.props.label ?? (childLabel || target)), target });
        if (events && typeof node.props.onButtonPress === 'function')
          this.callbacks.set(target, node.props.onButtonPress as () => object);
        return;
      }
      for (const child of children) if (typeof child !== 'string') walk(child);
    };
    if (this.layout.kind === 'component') {
      const render = reviveWidgetFunction(this.layout.source);
      walk(renderWidgetTree(render, safeProps, environmentFor(entry.timestamp, family, scheme)));
    } else {
      const tree = JSON.parse(this.layout.source);
      for (const child of tree.root.children ?? [])
        if (child.props?.text)
          texts.push(
            child.props.text.replace(/\{\{(\w+)\}\}/g, (_: string, key: string) =>
              String(safeProps[key] ?? '')
            )
          );
    }
    display.title = texts.shift() ?? this.name;
    display.subtitle = texts.join(' ');
    return display;
  }

  private refresh() {
    this.callbacks.clear();
    const current = this.entries.filter((entry) => entry.timestamp <= Date.now()).pop();
    if (current) this.render(current, true);
  }

  press(target: string) {
    this.refresh();
    const next = this.callbacks.get(target)?.();
    if (
      next &&
      typeof next === 'object' &&
      !(next instanceof Promise) &&
      typeof (next as PromiseLike<unknown>).then !== 'function'
    ) {
      const now = Date.now();
      const future = this.entries.filter((entry) => entry.timestamp > now);
      const current = this.entries.filter((entry) => entry.timestamp <= now).pop();
      this.updateTimeline([{ timestamp: now, props: { ...current?.props, ...next } }, ...future]);
    }
  }

  override reload() {
    super.reload();
  }

  updateTimeline(entries: ExpoTimelineEntry[]) {
    if (!Array.isArray(entries)) {
      throw new TypeError('Expected widget timeline entries array');
    }
    if (entries.some((entry) => !Number.isFinite(entry.timestamp)))
      throw new TypeError('Expected a valid widget timeline date');
    const ordered = entries
      .map(({ timestamp, props }) => ({ timestamp, props }))
      .sort((a, b) => a.timestamp - b.timestamp);
    const rendered = ordered.map((entry) => {
      const variants: Record<string, ReturnType<Widget['render']>> = {};
      for (const family of ['systemSmall', 'systemMedium', 'systemLarge']) {
        for (const scheme of ['light', 'dark']) {
          variants[family + '-' + scheme] = this.render(entry, false, family, scheme);
        }
      }
      return { ...entry, display: variants['systemMedium-light'], variants };
    });
    super.storeTimeline(JSON.stringify(rendered));
    this.entries = ordered;
    this.refresh();
  }

  async getTimeline() {
    try {
      const parsed = JSON.parse(super.readTimeline());
      return Array.isArray(parsed) ? (parsed as ExpoTimelineEntry[]) : [];
    } catch {
      return [];
    }
  }
}

function interaction(event: UserInteractionEvent) {
  active.get(event.source)?.press(event.target);
  native.emit('onExpoWidgetsUserInteraction', event);
}

function receive() {
  if (!active.size) return;
  for (const event of native.takePendingInteractions([...active.keys()])) {
    try {
      interaction(event);
    } catch (error) {
      console.warn('Widget interaction failed', error);
    }
  }
}

native.addListener('onExpoWidgetQueueChanged', receive);
AppState.addEventListener('change', (state) => {
  if (state === 'active') receive();
});
setTimeout(receive, 0);
Object.assign(native, { Widget });
if (__DEV__ || process.env.EXPO_PUBLIC_WIDGET_TEST_HOOKS === '1')
  Object.assign(native, {
    simulateUserInteraction: (source: string, target: string) =>
      interaction({ source, target, timestamp: Date.now(), type: 'ExpoWidgetsUserInteraction' }),
    simulatePushToStartToken: (activityPushToStartToken: string) =>
      native.emit('onExpoWidgetsPushToStartTokenReceived', { activityPushToStartToken }),
  });

export default native;
