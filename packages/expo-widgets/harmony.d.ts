declare module 'expo-widgets/build/widgetRuntime' {
  import type { WidgetEnvironment as Environment } from 'expo-widgets/build/Widgets.types';
  export type WidgetEnvironment = Environment;
  export type WidgetNode = {
    type: string;
    props: Record<string, unknown>;
  };
  export type WidgetFunction<P, E> = (props: P, environment: E) => unknown;
  export type ModifierFactory = (...args: unknown[]) => unknown;
  export function classifyLayout(layout: unknown):
    | {
        kind: 'component';
        source: string;
      }
    | {
        kind: 'tree';
        source: string;
      };
  export function reviveWidgetFunction<P, E>(
    source: string,
    _modifiers?: Record<string, ModifierFactory>
  ): WidgetFunction<P, E>;
  export function environmentFor(
    timestamp: number,
    family: string,
    scheme: string
  ): WidgetEnvironment;
  export function renderWidgetTree<P, E>(fn: WidgetFunction<P, E>, input: P, env: E): WidgetNode;
  export function renderVariants<P>(
    fn: WidgetFunction<P, WidgetEnvironment>,
    _name: string,
    props: P,
    date: number,
    _source?: string
  ): Record<string, Record<string, WidgetNode>>;
}
