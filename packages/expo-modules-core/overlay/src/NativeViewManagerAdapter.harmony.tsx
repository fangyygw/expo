import React, { forwardRef, useRef, useImperativeHandle } from 'react';
import {
  requireNativeComponent,
  View,
  StyleSheet,
  type ViewProps,
} from 'react-native';
import { ensureNativeModulesAreInstalled } from './ensureNativeModulesAreInstalled';

type ExpoSurfaceEvent = { nativeEvent?: { type?: string; data?: unknown } };
type ExpoSurfaceComponent = React.ComponentType<
  ViewProps & {
    expoName: string;
    expoProps: Record<string, unknown>;
    expoViewId: string;
    onExpoEvent?: (event: ExpoSurfaceEvent) => void;
  }
>;
const expoSurfaceGlobal = globalThis as { __expoSurfaceComp?: ExpoSurfaceComponent };
const Surface: ExpoSurfaceComponent =
  expoSurfaceGlobal.__expoSurfaceComp ??
  (expoSurfaceGlobal.__expoSurfaceComp = requireNativeComponent<
    ViewProps & {
      expoName: string;
      expoProps: Record<string, unknown>;
      expoViewId: string;
      onExpoEvent?: (event: ExpoSurfaceEvent) => void;
    }
  >('ExpoSurface'));
let next = 0;

export function serializePropValue(value: unknown, seen: WeakSet<object> = new WeakSet()): unknown {
  if (value === null || value === undefined) {
    return value;
  }
  if (typeof value === 'function') {
    return undefined;
  }
  if (typeof value !== 'object') {
    return value;
  }
  const sharedId = (value as { __expo_shared_object_id__?: unknown }).__expo_shared_object_id__;
  if (typeof sharedId === 'number') {
    return sharedId > 0 ? sharedId : undefined;
  }
  if (seen.has(value)) {
    return undefined;
  }
  seen.add(value);
  try {
    if (Array.isArray(value)) {
      return value.map((item) => serializePropValue(item, seen));
    }
    const maybeToJSON = (value as { toJSON?: unknown }).toJSON;
    if (typeof maybeToJSON === 'function') {
      return serializePropValue(maybeToJSON.call(value), seen);
    }
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(value)) {
      const nextValue = serializePropValue((value as Record<string, unknown>)[key], seen);
      if (nextValue !== undefined) {
        result[key] = nextValue;
      }
    }
    return result;
  } finally {
    seen.delete(value);
  }
}

export function requireNativeViewManager<P = Record<string, unknown>>(
  moduleName: string,
  viewName?: string
): React.ComponentType<P> {
  ensureNativeModulesAreInstalled();
  const name = viewName ? moduleName + '_' + viewName : moduleName;
  const config = globalThis.expo.getViewConfig(moduleName, viewName);
  const Component = forwardRef<View, ViewProps & Record<string, unknown>>((props, ref) => {
    const id = useRef('');
    if (!id.current) id.current = String(++next);
    const host = useRef<View>(null);
    useImperativeHandle(
      ref,
      () => {
        const target = host.current;
        if (!target) {
          return target as unknown as View;
        }
        Object.defineProperty(target, '__expo_view_id__', {
          configurable: true,
          value: id.current,
        });
        Object.defineProperty(target, 'getNativeRef', {
          configurable: true,
          value: () => host.current,
        });
        const mod = globalThis.expo?.modules?.[moduleName] as
          | { ViewPrototypes?: Record<string, Record<string, (...args: unknown[]) => Promise<unknown>>> }
          | undefined;
        const prototype = mod?.ViewPrototypes?.[name];
        const methods = (config as { commands?: string[] } | null)?.commands ?? [];
        for (const command of methods) {
          const protoFn = prototype?.[command];
          Object.defineProperty(target, command, {
            configurable: true,
            value:
              typeof protoFn === 'function'
                ? (...args: unknown[]) => protoFn.apply(target, args)
                : async () => {
                    throw new Error(`Native view command "${name}.${command}" is missing`);
                  },
          });
        }
        return target;
      },
      [moduleName, viewName, config]
    );
    const latest = useRef(props);
    latest.current = props;
    if (!config) {
      console.warn('Unregistered Expo Harmony view: ' + name);
      return <View {...(props as ViewProps)} ref={host} />;
    }
    const { children, style, ...rest } = props as ViewProps & Record<string, unknown>;
    const payload: Record<string, unknown> = {};
    for (const key of Object.keys(config.validAttributes)) {
      const value = rest[key];
      if (typeof value !== 'function') payload[key] = value;
      delete rest[key];
    }
    const serialized = (serializePropValue(payload) ?? {}) as Record<string, unknown>;
    const handleExpoEvent = (event: ExpoSurfaceEvent) => {
      const detail = event?.nativeEvent;
      if (!detail || typeof detail.type !== 'string') {
        return;
      }
      const fn = latest.current[detail.type];
      if (typeof fn === 'function') {
        fn({ nativeEvent: detail.data });
      }
    };
    return (
      <View {...rest} style={style} ref={host}>
        <Surface
          style={StyleSheet.absoluteFill}
          expoViewId={id.current}
          expoName={name}
          expoProps={serialized}
          onExpoEvent={handleExpoEvent}
        />
        {children}
      </View>
    );
  });
  Component.displayName = 'ExpoHarmony(' + name + ')';
  return Component as unknown as React.ComponentType<P>;
}
