'use strict';
const { withHarmonyBuildProfile } = require('expo/config-plugins');
function withHarmony(config, props) {
  const options = props?.harmony;
  if (options == null) return config;
  if (typeof options !== 'object' || Array.isArray(options))
    throw new Error('Expected a Harmony build properties object');
  for (const [key, value] of Object.entries(options)) {
    if (
      !['compatibleSdkVersion', 'targetSdkVersion'].includes(key) ||
      (value != null && (typeof value !== 'string' || !/^\d+\.\d+\.\d+\(\d+\)$/.test(value)))
    )
      throw new Error('Invalid Harmony build property: ' + key);
  }
  const pluginConfig = props;
  if (pluginConfig.harmony) {
    const { compatibleSdkVersion, targetSdkVersion } = pluginConfig.harmony;
    config = withHarmonyBuildProfile(config, (mod) => {
      const products = mod.modResults?.app?.products;
      if (!Array.isArray(products)) return mod;
      const api = (version) =>
        typeof version === 'string'
          ? Number(version.match(/\((\d+)\)$/)?.[1])
          : typeof version === 'number'
            ? version
            : Number.NaN;
      for (const product of products) {
        if (compatibleSdkVersion) product.compatibleSdkVersion = compatibleSdkVersion;
        if (targetSdkVersion) product.targetSdkVersion = targetSdkVersion;
        const compatApi = api(product.compatibleSdkVersion);
        const targetApi = api(product.targetSdkVersion);
        if (Number.isFinite(compatApi) && Number.isFinite(targetApi) && compatApi > targetApi) {
          throw new Error('HarmonyOS compatibleSdkVersion exceeds targetSdkVersion');
        }
      }
      return mod;
    });
  }
  return config;
}
module.exports = withHarmony;
