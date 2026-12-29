import {
  Button,
  HStack,
  Image,
  ProgressView,
  Text,
  VStack,
  ZStack,
  Spacer,
} from '@expo/ui/swift-ui';
import type { WidgetEnvironment as Environment, WidgetFamily } from './Widgets.types';
export type WidgetEnvironment = Environment;
export type WidgetNode = { type: string; props: Record<string, unknown> };
export type WidgetFunction<P, E> = (props: P, environment: E) => unknown;
export type ModifierFactory = (...args: unknown[]) => unknown;
const layouts = new Map<string, Function>();
const ids = new WeakMap<Function, string>();

// Keep closures in the app runtime. Only rendered, serializable data crosses into a card.
export function classifyLayout(layout: unknown) {
  if (typeof layout === 'function') {
    const source = ids.get(layout) ?? 'expo-widget-' + layouts.size;
    layouts.set(source, layout);
    ids.set(layout, source);
    return { kind: 'component' as const, source };
  }
  if (typeof layout === 'string') {
    if (layouts.has(layout)) return { kind: 'component' as const, source: layout };
    try {
      const data = JSON.parse(layout);
      if (data?.root) return { kind: 'tree' as const, source: layout };
    } catch {}
  }
  throw new TypeError('Expected a widget function or JSON layout');
}
export function reviveWidgetFunction<P, E>(
  source: string,
  _modifiers: Record<string, ModifierFactory> = {}
): WidgetFunction<P, E> {
  const render = layouts.get(source);
  if (!render) throw new TypeError('Widget function is not registered in this runtime');
  return render as WidgetFunction<P, E>;
}
export function environmentFor(
  timestamp: number,
  family: string,
  scheme: string
): WidgetEnvironment {
  return {
    date: new Date(timestamp),
    widgetFamily: family as WidgetFamily,
    colorScheme: scheme === 'dark' ? 'dark' : 'light',
    configuration: undefined,
  };
}
// Minifiers rename function components, so resolve known view types by identity.
const names = new Map<unknown, string>(
  Object.entries({ Button, HStack, Image, ProgressView, Text, VStack, ZStack, Spacer }).map(
    ([key, view]) => [view, key]
  )
);
const REACT_FRAGMENT = Symbol.for('react.fragment');
type ElementNode = {
  type: string | symbol | ((props: Record<string, unknown>) => unknown) | { displayName?: string; name?: string };
  props: Record<string, unknown>;
};
export function renderWidgetTree<P, E>(fn: WidgetFunction<P, E>, input: P, env: E): WidgetNode {
  let counter = 0;
  function visit(element: unknown): WidgetNode {
    if (element == null || typeof element === 'boolean') {
      return { type: 'Fragment', props: { children: [] } };
    }
    if (typeof element !== 'object') {
      return { type: 'TextView', props: { children: [String(element)] } };
    }
    const el = element as ElementNode;
    if (el.type === REACT_FRAGMENT) {
      const rawChildren = Array.isArray(el.props?.children) ? el.props.children : [el.props?.children];
      return {
        type: 'Fragment',
        props: {
          children: rawChildren
            .flat(Infinity)
            .filter((x) => x != null && typeof x !== 'boolean')
            .map((x) => (typeof x === 'object' ? visit(x) : String(x))),
        },
      };
    }
    if (typeof el.type === 'function' && !names.has(el.type)) {
      return visit(el.type(el.props ?? {}));
    }
    const kind =
      typeof el.type === 'string'
        ? el.type
        : typeof el.type === 'symbol'
          ? 'Fragment'
          : (names.get(el.type) ?? el.type.displayName ?? el.type.name ?? 'Unknown');
    const aliases: Record<string, string> = {
      Text: 'TextView',
      VStack: 'VStackView',
      HStack: 'HStackView',
      Image: 'ImageView',
    };
    const type = aliases[kind] ?? kind;
    const props = { ...(el.props ?? {}) };
    const children = Array.isArray(props.children) ? props.children : [props.children];
    props.children = children
      .flat(Infinity)
      .filter((x) => x != null && typeof x !== 'boolean')
      .map((x) => (typeof x === 'object' ? visit(x) : String(x)));
    if (type === 'Button') {
      props.target ??= '__expo_widgets_target_' + counter++;
      props.onButtonPress = props.onPress;
      delete props.onPress;
    }
    return { type, props };
  }
  return visit(fn(input, env));
}
export function renderVariants<P>(
  fn: WidgetFunction<P, WidgetEnvironment>,
  _name: string,
  props: P,
  date: number,
  _source?: string
) {
  const variants: Record<string, Record<string, WidgetNode>> = {};
  for (const family of ['systemSmall', 'systemMedium', 'systemLarge']) {
    const render = (scheme: string) =>
      renderWidgetTree(fn, props, environmentFor(date, family, scheme));
    variants[family] = { light: render('light'), dark: render('dark') };
  }
  return variants;
}
