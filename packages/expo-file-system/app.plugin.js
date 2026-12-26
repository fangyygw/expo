'use strict';
const { createRunOncePlugin, withHarmonyPermissions } = require('expo/config-plugins');
const pkg = require('./package.json');
function withHarmony(config, props) {
  return withHarmonyPermissions(config, ['ohos.permission.INTERNET']);
}
module.exports = createRunOncePlugin(withHarmony, pkg.name, pkg.version);
