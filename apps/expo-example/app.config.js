/*!
 * @expo-rnoh-copyright
 *
 * Copyright 2026-present, Baoshuo <i@baoshuo.ren> ( https://baoshuo.ren ).
 * Released under MIT license. https://github.com/renbaoshuo/expo-harmony
 */

'use strict';

export default ({config}) => ({
  ...config,
  runtimeVersion: process.env.EXPO_RUNTIME_VERSION ?? config.runtimeVersion,
  updates: {
    ...config.updates,
    ...(process.env.EXPO_UPDATES_URL ? {url: process.env.EXPO_UPDATES_URL} : {}),
  }
});
