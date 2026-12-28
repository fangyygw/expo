import { DevSettings, TurboModuleRegistry, type TurboModule } from 'react-native';

import uuid from './uuid/index.web';

type ExpoCoreBridge = TurboModule & {
  installModules(): void;
};

export function ensureNativeModulesAreInstalled(): void {
  if (globalThis.expo) return;
  const bridge = TurboModuleRegistry.getEnforcing<ExpoCoreBridge>('ExpoModulesCore');
  bridge.installModules();
  Object.assign(globalThis.expo, {
    uuidv5: uuid.v5,
    reloadAppAsync: async () => DevSettings.reload(),
  });
}
