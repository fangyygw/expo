import React, { forwardRef, useLayoutEffect, useRef, useImperativeHandle } from 'react';
import {
  DeviceEventEmitter,
  TurboModuleRegistry,
  type TurboModule,
  requireNativeComponent,
  View,
  StyleSheet,
  type ViewProps,
} from 'react-native';
import { ensureNativeModulesAreInstalled } from './ensureNativeModulesAreInstalled';

type ExpoSurfaceComponent = React.ComponentType<
  ViewProps & { expoName: string; expoProps: string; expoViewId: string }
>;
const expoSurfaceGlobal = globalThis as { __expoSurfaceComp?: ExpoSurfaceComponent };
const Surface: ExpoSurfaceComponent =
  expoSurfaceGlobal.__expoSurfaceComp ??
  (expoSurfaceGlobal.__expoSurfaceComp = requireNativeComponent<
    ViewProps & { expoName: string; expoProps: string; expoViewId: string }
  >('ExpoSurface'));
let next = 0;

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
    useImperativeHandle(ref, () => {
      const target = host.current!;
      const methods = (config as { commands?: string[] } | null)?.commands ?? [];
      for (const command of methods) {
        Object.defineProperty(target, command, {
          configurable: true,
          value: async (...args: unknown[]) => {
            const bridge = TurboModuleRegistry.getEnforcing<
              TurboModule & { invoke(name: string, method: string, args: string): Promise<string> }
            >('ExpoModulesCore');
            const result = JSON.parse(
              await bridge.invoke(
                moduleName,
                '__view',
                JSON.stringify([id.current, command, ...args])
              )
            );
            if (result.code) throw Object.assign(new Error(result.error), { code: result.code });
            return result.value;
          },
        });
      }
      return target;
    }, []);
    const latest = useRef(props);
    latest.current = props;
    useLayoutEffect(() => {
      const sub = DeviceEventEmitter.addListener('expo:view:' + id.current, ({ type, data }) => {
        const fn = latest.current[type];
        if (typeof fn === 'function') fn({ nativeEvent: data });
      });
      return () => sub.remove();
    }, []);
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
    const serialized = JSON.stringify(
      payload,
      (_, value) => value?.__expo_shared_object_id__ ?? value
    );
    return (
      <View {...rest} style={style} ref={host}>
        <Surface
          style={StyleSheet.absoluteFill}
          expoViewId={id.current}
          expoName={name}
          expoProps={serialized}
        />
        {children}
      </View>
    );
  });
  Component.displayName = 'ExpoHarmony(' + name + ')';
  return Component as unknown as React.ComponentType<P>;
}
