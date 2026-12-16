const original = require('./build/withPatchPlugin');
const { withFinalizedMod } = require('@expo/config-plugins');
const { apply } = require('./bin/harmony.cjs');
module.exports = (config, options) =>
  withFinalizedMod(original.default(config, options), [
    'harmony',
    async (mod) => {
      apply(mod.modRequest.projectRoot, mod.modRequest.platformProjectRoot);
      return mod;
    },
  ]);
