const {
  getWebPreset,
  getIOSPreset,
  getAndroidPreset,
  getHarmonyPreset,
  getNodePreset,
} = require('./getPlatformPreset');
const { getWatchPlugins, withWatchPlugins } = require('./withWatchPlugins');

module.exports = {
  getWatchPlugins,
  withWatchPlugins,
  getWebPreset,
  getIOSPreset,
  getAndroidPreset,
  getHarmonyPreset,
  getNodePreset,
};
