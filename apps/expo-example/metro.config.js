/*!
 * @expo-rnoh-copyright
 *
 * Copyright 2026-present, Baoshuo <i@baoshuo.ren> ( https://baoshuo.ren ).
 * Released under MIT license. https://github.com/renbaoshuo/expo-harmony
 */

'use strict';

const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const isHarmony = process.env.EXPO_METRO_TARGET === 'harmony';

const config = getDefaultConfig(projectRoot);

// CNG `harmony/` trees (each with full oh_modules) live in every workspace
// package. Metro only bundles JS, so keep the crawler/watcher out of them:
// resolver.blockList doubles as the file-map crawl/watch ignore list
// (metro createFileMap.js), and the default fs watcher would otherwise blow
// past the per-user inotify limit (~220k directories here). Same story for
// sibling apps (never a resolution root for this app) and Gradle
// `android/build` outputs nested inside node_modules.
const blocked = Array.isArray(config.resolver.blockList)
  ? config.resolver.blockList
  : config.resolver.blockList
    ? [config.resolver.blockList]
    : [];
// [\\/] matches both separators — Windows paths reach blockList with backslashes.
config.resolver.blockList = [
  ...blocked,
  /[\\/]harmony[\\/]/,
  /[\\/]android[\\/]build[\\/]/,
  /[\\/]apps[\\/]go[\\/]/,
];

if (isHarmony) {
  // Separate Harmony's Babel output from other native platforms and older widget transforms.
  config.cacheVersion =
    (config.cacheVersion || '') +
    '-harmony-widgets-1-' +
    (process.env.EXPO_PUBLIC_HARMONY_VERIFY === '1' ? 'test' : 'app');
  // The demo exercises simulated FormKit events without requiring a physical card.
  process.env.EXPO_PUBLIC_WIDGET_TEST_HOOKS = '1';
  const enhance = config.server.enhanceMiddleware;
  const devtools = require('./metro/devtools');
  config.server.enhanceMiddleware = (middleware, server) => {
    const next = enhance ? enhance(middleware, server) : middleware;
    return (request, response, fallback) =>
      devtools(request, response, () => next(request, response, fallback));
  };

  // Native HAR build trees contain copies of RNOH and are not JS source roots.
  const blockList = config.resolver.blockList;
  config.resolver.blockList = [
    ...(Array.isArray(blockList) ? blockList : blockList ? [blockList] : []),
    /[\\/]harmony[\\/]/,
  ];
}

module.exports = config;
