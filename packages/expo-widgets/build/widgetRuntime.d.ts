import type { WidgetEnvironment as Environment } from './Widgets.types';
export type WidgetEnvironment = Environment;
export type WidgetNode = {
    type: string;
    props: Record<string, unknown>;
};
export type WidgetFunction<P, E> = (props: P, environment: E) => unknown;
export type ModifierFactory = (...args: unknown[]) => unknown;
export declare function classifyLayout(layout: unknown): {
    kind: "component";
    source: string;
} | {
    kind: "tree";
    source: string;
};
export declare function reviveWidgetFunction<P, E>(source: string, _modifiers?: Record<string, ModifierFactory>): WidgetFunction<P, E>;
export declare function environmentFor(timestamp: number, family: string, scheme: string): WidgetEnvironment;
export declare function renderWidgetTree<P, E>(fn: WidgetFunction<P, E>, input: P, env: E): WidgetNode;
export declare function renderVariants<P>(fn: WidgetFunction<P, WidgetEnvironment>, _name: string, props: P, date: number, _source?: string): Record<string, Record<string, WidgetNode>>;
//# sourceMappingURL=widgetRuntime.d.ts.map