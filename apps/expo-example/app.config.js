/*!
 * @expo-rnoh-copyright
 *
 * Copyright 2026-present, Baoshuo <i@baoshuo.ren> ( https://baoshuo.ren ).
 * Released under MIT license. https://github.com/renbaoshuo/expo-harmony
 */

'use strict';

export default ({config}) => ({
  ...config,
  // The stock Harmony debug profile cannot install HAPs that request
  // READ_IMAGEVIDEO / WRITE_IMAGEVIDEO. Use the full-library fixture only
  // with a profile authorized for those permissions.
  plugins: [
    ...(config.plugins ?? []),
    ...(process.env.EXPO_EXAMPLE_MEDIA_LIBRARY_PROFILE === '1'
      ? [['expo-media-library', { granularPermissions: ['photo'] }]]
      : []),
  ],
  runtimeVersion: process.env.EXPO_RUNTIME_VERSION ?? config.runtimeVersion,
  updates: {
    ...config.updates,
    ...(process.env.EXPO_UPDATES_URL ? {url: process.env.EXPO_UPDATES_URL} : {}),
  }
});
