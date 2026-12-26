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
function withHarmony(config, props) {
  const { calendarPermission, writeOnlyCalendarPermission, writeOnlyAccess } = props ?? {};
  const shouldAddHarmonyCalendarPermissions = writeOnlyAccess
    ? writeOnlyCalendarPermission !== false
    : calendarPermission !== false;
  if (shouldAddHarmonyCalendarPermissions) {
    config = withHarmonyModuleJson5(config, (config) => {
      const moduleConfig = (config.modResults.module ??= {});
      const abilities = (moduleConfig.abilities ??= []);
      const mainElement = moduleConfig.mainElement ?? abilities[0]?.name ?? 'EntryAbility';
      const entryAbility = abilities.find((a) => a.name === mainElement) ?? abilities[0];
      const abilityName = entryAbility?.name ?? mainElement;
      const requests = (moduleConfig.requestPermissions ??= []);
      upsertHarmonyPermission(requests, {
        name: 'ohos.permission.READ_CALENDAR',
        reason: '$string:expo_read_calendar',
        usedScene: { abilities: [abilityName], when: 'inuse' },
      });
      upsertHarmonyPermission(requests, {
        name: 'ohos.permission.WRITE_CALENDAR',
        reason: '$string:expo_write_calendar',
        usedScene: { abilities: [abilityName], when: 'inuse' },
      });
      return config;
    });
  }
  return config;
}
module.exports = createRunOncePlugin(withHarmony, pkg.name, pkg.version);
