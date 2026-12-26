'use strict';
const { createRunOncePlugin, withHarmonyModuleJson5 } = require('expo/config-plugins');
const pkg = require('./package.json');
function upsertHarmonyPermission(requests, entry) {
  const existing = requests.find((item) => item.name === entry.name);
  if (!existing) {
    requests.push(entry);
    return;
  }
  if (entry.reason && !existing.reason) {
    existing.reason = entry.reason;
  }
  if (entry.usedScene && !existing.usedScene) {
    existing.usedScene = entry.usedScene;
  }
}
const withHarmonySensors = (config, { motionPermission }) => {
  return withHarmonyModuleJson5(config, (config) => {
    const moduleConfig = (config.modResults.module ??= {});
    const abilities = (moduleConfig.abilities ??= []);
    const mainElement = moduleConfig.mainElement ?? abilities[0]?.name ?? 'EntryAbility';
    const entryAbility = abilities.find((a) => a.name === mainElement) ?? abilities[0];
    const abilityName = entryAbility?.name ?? mainElement;
    const requests = (moduleConfig.requestPermissions ??= []);
    upsertHarmonyPermission(requests, { name: 'ohos.permission.ACCELEROMETER' });
    upsertHarmonyPermission(requests, { name: 'ohos.permission.GYROSCOPE' });
    if (motionPermission !== false) {
      upsertHarmonyPermission(requests, {
        name: 'ohos.permission.ACTIVITY_MOTION',
        reason: '$string:expo_activity_motion',
        usedScene: { abilities: [abilityName], when: 'inuse' },
      });
    }
    return config;
  });
};
function withHarmony(config, props) {
  return withHarmonySensors(config, props ?? {});
}
module.exports = createRunOncePlugin(withHarmony, pkg.name, pkg.version);
