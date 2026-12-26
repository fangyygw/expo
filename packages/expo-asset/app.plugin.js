'use strict';
const { createRunOncePlugin } = require('expo/config-plugins');
const pkg = require('./package.json');
const { withAssetsHarmony } = require('./plugin/build/withAssetsHarmony');
function withHarmony(config, props) {
  return props?.assets?.length ? withAssetsHarmony(config, props.assets) : config;
}
module.exports = createRunOncePlugin(withHarmony, pkg.name, pkg.version);
