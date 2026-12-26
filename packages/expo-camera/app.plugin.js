'use strict';
const { createRunOncePlugin, withHarmonyPermissions } = require('expo/config-plugins');
const pkg = require('./package.json');
function withHarmony(config, props) {
  const permissions = [];
  if (props?.cameraPermission !== false) permissions.push('ohos.permission.CAMERA');
  if (props?.microphonePermission !== false && props?.recordAudioAndroid !== false)
    permissions.push('ohos.permission.MICROPHONE');
  return permissions.length ? withHarmonyPermissions(config, permissions) : config;
}
module.exports = createRunOncePlugin(withHarmony, pkg.name, pkg.version);
