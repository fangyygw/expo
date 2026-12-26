'use strict';
const {
  createRunOncePlugin,
  withHarmonyPermissions,
  withHarmonyModuleJson5,
} = require('expo/config-plugins');
const pkg = require('./package.json');
function withHarmony(config, props) {
  const {
    microphonePermission,
    recordAudioAndroid = true,
    enableBackgroundRecording = false,
    enableBackgroundPlayback = true,
  } = props ?? {};
  const harmonyPermissions = [];
  if (microphonePermission !== false && recordAudioAndroid !== false) {
    config = withHarmonyModuleJson5(config, (config) => {
      const module = (config.modResults.module ??= {});
      const ability = module.mainElement ?? module.abilities?.[0]?.name ?? 'EntryAbility';
      const requests = (module.requestPermissions ??= []);
      const name = 'ohos.permission.MICROPHONE';
      const existing = requests.find((entry) => entry.name === name);
      const microphone = existing ?? { name };
      microphone.reason ??= '$string:expo_microphone';
      microphone.usedScene ??= { abilities: [ability], when: 'inuse' };
      if (!existing) requests.push(microphone);
      return config;
    });
  }
  if (enableBackgroundPlayback || enableBackgroundRecording) {
    harmonyPermissions.push('ohos.permission.KEEP_BACKGROUND_RUNNING');
  }
  if (harmonyPermissions.length > 0) {
    config = withHarmonyPermissions(config, harmonyPermissions);
  }
  if (enableBackgroundPlayback || enableBackgroundRecording) {
    config = withHarmonyModuleJson5(config, (config) => {
      const abilities = config.modResults?.module?.abilities ?? [];
      const mainElement = config.modResults?.module?.mainElement;
      const entryAbility = abilities.find((a) => a.name === mainElement) ?? abilities[0];
      if (entryAbility) {
        const modes = (entryAbility.backgroundModes ??= []);
        if (enableBackgroundPlayback && !modes.includes('audioPlayback')) {
          modes.push('audioPlayback');
        }
        if (enableBackgroundRecording && !modes.includes('audioRecording')) {
          modes.push('audioRecording');
        }
      }
      return config;
    });
  }
  return config;
}
module.exports = createRunOncePlugin(withHarmony, pkg.name, pkg.version);
