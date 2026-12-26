'use strict';
const { createRunOncePlugin, withHarmonyModuleJson5 } = require('expo/config-plugins');
const pkg = require('./package.json');
const EXPO_TASK_EXTENSION = {
  name: 'ExpoTaskExtension',
  type: 'workScheduler',
  srcEntry: './ets/ExpoTaskExtension.ets',
  exported: false,
};
const withHarmonyBackgroundFetch = (config) => {
  return withHarmonyModuleJson5(config, (config) => {
    const moduleConfig = (config.modResults.module ??= {});
    const extensions = (moduleConfig.extensionAbilities ??= []);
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
function withHarmony(config, props) {
  return withHarmonyBackgroundFetch(config);
}
module.exports = createRunOncePlugin(withHarmony, pkg.name, pkg.version);
