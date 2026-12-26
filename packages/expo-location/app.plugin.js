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
const withHarmonyLocation = (
  config,
  {
    isHarmonyBackgroundLocationEnabled,
    isHarmonyMotionActivityEnabled,
    isIosBackgroundLocationEnabled,
    isAndroidBackgroundLocationEnabled,
    isAndroidForegroundServiceEnabled,
    isAndroidMotionActivityEnabled,
  }
) => {
  const enableBackgroundLocation =
    isHarmonyBackgroundLocationEnabled !== undefined
      ? Boolean(isHarmonyBackgroundLocationEnabled)
      : Boolean(
          config.harmony?.backgroundLocation ||
            isIosBackgroundLocationEnabled ||
            isAndroidBackgroundLocationEnabled ||
            isAndroidForegroundServiceEnabled
        );
  const enableMotionActivity =
    isHarmonyMotionActivityEnabled !== undefined
      ? Boolean(isHarmonyMotionActivityEnabled)
      : Boolean(isAndroidMotionActivityEnabled);
  return withHarmonyModuleJson5(config, (config) => {
    const moduleConfig = (config.modResults.module ??= {});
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
    if (enableMotionActivity) {
      upsertHarmonyPermission(requests, {
        name: 'ohos.permission.ACTIVITY_MOTION',
        reason: '$string:expo_location_motion',
        usedScene: { abilities: [abilityName], when: 'inuse' },
      });
    }
    if (enableBackgroundLocation) {
      upsertHarmonyPermission(requests, {
        name: 'ohos.permission.KEEP_BACKGROUND_RUNNING',
      });
      upsertHarmonyPermission(requests, {
        name: 'ohos.permission.LOCATION_IN_BACKGROUND',
        reason: '$string:expo_background_location',
        usedScene: { abilities: [abilityName], when: 'always' },
      });
      if (entryAbility) {
        const modes = (entryAbility.backgroundModes ??= []);
        if (!modes.includes('location')) {
          modes.push('location');
        }
      }
    }
    return config;
  });
};
function withHarmony(config, props) {
  return withHarmonyLocation(config, props ?? {});
}
module.exports = createRunOncePlugin(withHarmony, pkg.name, pkg.version);
