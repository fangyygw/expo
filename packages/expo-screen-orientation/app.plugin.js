'use strict';
const { createRunOncePlugin, withHarmonyModuleJson5 } = require('expo/config-plugins');
const pkg = require('./package.json');
const assert = require('node:assert');
const HARMONY_ORIENTATION_LOCK = {
  DEFAULT: 'unspecified',
  ALL: 'auto_rotation',
  PORTRAIT: 'auto_rotation_portrait',
  PORTRAIT_UP: 'portrait',
  PORTRAIT_DOWN: 'portrait_inverted',
  LANDSCAPE: 'auto_rotation_landscape',
  LANDSCAPE_LEFT: 'landscape_inverted',
  LANDSCAPE_RIGHT: 'landscape',
};
function setHarmonyInitialOrientation(config, moduleJson5) {
  const initialOrientation = config.initialOrientation;
  const moduleSection = moduleJson5.module;
  const abilities = Array.isArray(moduleSection?.abilities) ? moduleSection.abilities : undefined;
  const targetAbility =
    abilities?.find((ability) => ability?.name === moduleSection?.mainElement) ?? abilities?.[0];
  if (!initialOrientation) {
    if (targetAbility) {
      delete targetAbility.orientation;
    }
    return moduleJson5;
  }
  assert(
    initialOrientation in HARMONY_ORIENTATION_LOCK,
    `Invalid initial orientation "${initialOrientation}" expected one of: ${Object.keys(HARMONY_ORIENTATION_LOCK).join(', ')}`
  );
  if (targetAbility) {
    targetAbility.orientation = HARMONY_ORIENTATION_LOCK[initialOrientation];
  }
  return moduleJson5;
}
function withHarmony(config, props) {
  const { initialOrientation } = props ?? {};
  config = withHarmonyModuleJson5(config, (config) => {
    const extendedConfig = {
      ...config,
      initialOrientation,
    };
    config.modResults = setHarmonyInitialOrientation(extendedConfig, config.modResults);
    return config;
  });
  return config;
}
module.exports = createRunOncePlugin(withHarmony, pkg.name, pkg.version);
module.exports.HARMONY_ORIENTATION_LOCK = HARMONY_ORIENTATION_LOCK;
module.exports.setHarmonyInitialOrientation = setHarmonyInitialOrientation;
