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
const withHarmonyMapsLocation = (config) => {
  return withHarmonyModuleJson5(config, (modConfig) => {
    const moduleConfig = (modConfig.modResults.module ??= {});
    const abilities = (moduleConfig.abilities ??= []);
    const mainElement = moduleConfig.mainElement ?? abilities[0]?.name ?? 'EntryAbility';
    const entryAbility = abilities.find((a) => a.name === mainElement) ?? abilities[0];
    const abilityName = entryAbility?.name ?? mainElement;
    const requests = (moduleConfig.requestPermissions ??= []);
    upsertHarmonyPermission(requests, {
      name: 'ohos.permission.APPROXIMATELY_LOCATION',
      reason: '$string:expo_approximately_location',
      usedScene: { abilities: [abilityName], when: 'inuse' },
    });
    upsertHarmonyPermission(requests, {
      name: 'ohos.permission.LOCATION',
      reason: '$string:expo_location',
      usedScene: { abilities: [abilityName], when: 'inuse' },
    });
    return modConfig;
  });
};
function withHarmony(config, props) {
  return props?.requestLocationPermission ? withHarmonyMapsLocation(config) : config;
}
module.exports = createRunOncePlugin(withHarmony, pkg.name, pkg.version);
