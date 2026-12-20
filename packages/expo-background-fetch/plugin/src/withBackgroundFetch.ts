import {
  AndroidConfig,
  ConfigPlugin,
  createRunOncePlugin,
  withHarmonyModuleJson5,
  withInfoPlist,
} from 'expo/config-plugins';

const pkg = require('../../package.json');

const EXPO_TASK_EXTENSION = {
  name: 'ExpoTaskExtension',
  type: 'workScheduler',
  srcEntry: './ets/ExpoTaskExtension.ets',
  exported: false,
};

const withHarmonyBackgroundFetch: ConfigPlugin = (config) => {
  return withHarmonyModuleJson5(config, (config) => {
    const moduleConfig = (config.modResults.module ??= {});
    const extensions: Record<string, any>[] = (moduleConfig.extensionAbilities ??= []);
    const existing = extensions.find((item) => item.name === EXPO_TASK_EXTENSION.name);
    if (!existing) {
      extensions.push({ ...EXPO_TASK_EXTENSION });
    } else {
      existing.type ??= EXPO_TASK_EXTENSION.type;
      existing.srcEntry ??= EXPO_TASK_EXTENSION.srcEntry;
      if (existing.exported === undefined) {
        existing.exported = EXPO_TASK_EXTENSION.exported;
      }
    }
    return config;
  });
};

const withBackgroundFetch: ConfigPlugin = (config) => {
  // TODO: Maybe entitlements are needed

  config = withInfoPlist(config, (config) => {
    if (!Array.isArray(config.modResults.UIBackgroundModes)) {
      config.modResults.UIBackgroundModes = [];
    }
    if (!config.modResults.UIBackgroundModes.includes('fetch')) {
      config.modResults.UIBackgroundModes.push('fetch');
    }
    return config;
  });

  config = AndroidConfig.Permissions.withPermissions(config, [
    'android.permission.RECEIVE_BOOT_COMPLETED',
    'android.permission.WAKE_LOCK',
  ]);

  return withHarmonyBackgroundFetch(config);
};

export default createRunOncePlugin(withBackgroundFetch, pkg.name, pkg.version);
