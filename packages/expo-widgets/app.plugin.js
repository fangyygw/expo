'use strict';
const { createRunOncePlugin } = require('expo/config-plugins');
const pkg = require('./package.json');
const { default: withHarmonyWidgets } = require('./plugin/build/harmony/withHarmonyWidgets');
function withHarmony(config, props) {
  return withHarmonyWidgets(config, { widgets: props?.widgets ?? [] });
}
module.exports = createRunOncePlugin(withHarmony, pkg.name, pkg.version);
