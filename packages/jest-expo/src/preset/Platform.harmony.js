'use strict';

const Platform = {
  OS: 'harmony',
  Version: 12,
  isPad: false,
  isTV: false,
  isVision: false,
  isTesting: true,
  isDisableAnimations: false,
  constants: {
    isTesting: true,
    osFullName: 'OpenHarmony-5.0',
    deviceType: 'phone',
    reactNativeVersion: { major: 0, minor: 86, patch: 3, prerelease: null },
  },
  select(options) {
    if ('harmony' in options) return options.harmony;
    return 'native' in options ? options.native : options.default;
  },
};

module.exports = { __esModule: true, default: Platform };
