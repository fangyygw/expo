'use strict';
const { createRunOncePlugin, withHarmonyPermissions } = require('expo/config-plugins');
const pkg = require('./package.json');
function withHarmony(config, props) {
  return props?.faceIDPermission === false
    ? config
    : withHarmonyPermissions(config, ['ohos.permission.ACCESS_BIOMETRIC']);
}
module.exports = createRunOncePlugin(withHarmony, pkg.name, pkg.version);
