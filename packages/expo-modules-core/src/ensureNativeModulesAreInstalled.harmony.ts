import {
  DeviceEventEmitter,
  DevSettings,
  TurboModuleRegistry,
  type TurboModule,
} from 'react-native';

import { createHarmonyObjects } from './HarmonyObjects';
import { createHarmonyRegistry, type HarmonyBridge } from './HarmonyRegistry';
import { EventEmitter, NativeModule } from './polyfill/CoreModule';
import uuid from './uuid/index.web';
import { forgetUIReference, installHarmonyUIRuntime } from './worklets/HarmonyRuntime';

export function ensureNativeModulesAreInstalled(): void {
  if (globalThis.expo) return;
  const bridge = TurboModuleRegistry.getEnforcing<TurboModule & HarmonyBridge>('ExpoModulesCore');
  const [cache, documents] = JSON.parse(bridge.directories()) as [string, string];
  const views = JSON.parse(bridge.viewConfigs());
  globalThis.expo = {
    EventEmitter,
    NativeModule,
    ...createHarmonyObjects((id) => {
      try {
        forgetUIReference(id);
      } finally {
        bridge.releaseObject(id);
      }
    }),
    modules: createHarmonyRegistry(bridge, (event, listener) =>
      DeviceEventEmitter.addListener(event, listener)
    ),
    uuidv4: () => bridge.uuid(),
    uuidv5: uuid.v5,
    cacheDir: cache,
    documentsDir: documents,
    expoModulesCoreVersion: { version: '57.0.26-oh.3', major: 57, minor: 0, patch: 26 },
    getViewConfig: (name, view) => views[view ? name + '_' + view : name] ?? null,
    reloadAppAsync: async () => DevSettings.reload(),
    installOnUIRuntime: installHarmonyUIRuntime,
  };
}
