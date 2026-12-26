'use strict';
const { createRunOncePlugin } = require('expo/config-plugins');
const pkg = require('./package.json');
const { withHarmonyStatusBar } = require('./plugin/build/withStatusBarHarmony');
function withHarmony(config, props) {
  const value = {};
  if (props?.style != null) value.style = props.style;
  if (props?.hidden != null) value.hidden = props.hidden;
  if (!Object.keys(value).length) return config;
  config.extra ??= {};
  config.extra[pkg.name] = value;
  return withHarmonyStatusBar(config, value);
}
module.exports = createRunOncePlugin(withHarmony, pkg.name, pkg.version);
