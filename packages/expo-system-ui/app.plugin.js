'use strict';
const { createRunOncePlugin } = require('expo/config-plugins');
const pkg = require('./package.json');
const { withHarmonySystemUI } = require('./plugin/build/withHarmonySystemUI');
function withHarmony(config, props) {
  return withHarmonySystemUI(config);
}
module.exports = createRunOncePlugin(withHarmony, pkg.name, pkg.version);
