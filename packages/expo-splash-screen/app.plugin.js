'use strict';
const { createRunOncePlugin } = require('expo/config-plugins');
const pkg = require('./package.json');
const { withHarmonySplashScreen } = require('./plugin/build/withHarmonySplashScreen');
function withHarmony(config, props) {
  return props == null ? config : withHarmonySplashScreen(config, props);
}
module.exports = createRunOncePlugin(withHarmony, pkg.name, pkg.version);
