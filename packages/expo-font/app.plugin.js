'use strict';
const { createRunOncePlugin } = require('expo/config-plugins');
const pkg = require('./package.json');
const { withFontsHarmony } = require('./plugin/build/withFontsHarmony');
function withHarmony(config, props) {
  const fonts = [...(props?.fonts ?? []), ...(props?.harmony?.fonts ?? [])];
  return fonts.length ? withFontsHarmony(config, fonts) : config;
}
module.exports = createRunOncePlugin(withHarmony, pkg.name, pkg.version);
