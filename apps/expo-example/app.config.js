'use strict';

export default ({config}) => ({
  ...config,
  plugins: [...(config.plugins ?? [])],
  runtimeVersion: process.env.EXPO_RUNTIME_VERSION ?? config.runtimeVersion,
  updates: {
    ...config.updates,
    ...(process.env.EXPO_UPDATES_URL ? {url: process.env.EXPO_UPDATES_URL} : {}),
  }
});
