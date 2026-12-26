'use strict';
const { withHarmonyPermissions, withHarmonyModuleJson5 } = require('expo/config-plugins');
function withHarmony(config, props) {
  const { supportsBackgroundPlayback } = props ?? {};
  if (supportsBackgroundPlayback) {
    config = withHarmonyPermissions(config, ['ohos.permission.KEEP_BACKGROUND_RUNNING']);
    config = withHarmonyModuleJson5(config, (config) => {
      const abilities = config.modResults?.module?.abilities ?? [];
      const mainElement = config.modResults?.module?.mainElement;
      const entryAbility = abilities.find((a) => a.name === mainElement) ?? abilities[0];
      if (entryAbility) {
        const modes = (entryAbility.backgroundModes ??= []);
        if (!modes.includes('audioPlayback')) {
          modes.push('audioPlayback');
        }
      }
      return config;
    });
  }
  return config;
}
module.exports = withHarmony;
