'use strict';

const fs = require('node:fs');
const path = require('node:path');

let rnResolver = null;
try {
  rnResolver = require('@react-native/jest-preset/jest/resolver.js');
} catch {}

const harmonyPlatformPath = require.resolve('./Platform.harmony.js');
const selfStubCache = new Map();

function isSelfReexportStub(filePath) {
  if (selfStubCache.has(filePath)) return selfStubCache.get(filePath);
  let result = false;
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const baseName = path.basename(filePath, '.js');
    result =
      content.includes(`'./${baseName}'`) || content.includes(`"./${baseName}"`);
  } catch {}
  selfStubCache.set(filePath, result);
  return result;
}

function resolveWithFallback(request, options) {
  if (rnResolver) {
    return rnResolver(request, options);
  }
  const originalPackageFilter = options.packageFilter;
  return options.defaultResolver(request, {
    ...options,
    packageFilter: (pkg) => {
      const filteredPkg = originalPackageFilter ? originalPackageFilter(pkg) : pkg;
      if (filteredPkg.name === 'react-native') {
        delete filteredPkg.exports;
      }
      return filteredPkg;
    },
  });
}

function isInsideReactNative(filePath) {
  if (!filePath) return false;
  const normalized = filePath.replace(/\\/g, '/');
  return /(?:^|\/)node_modules\/react-native(?:\/|$)/.test(normalized);
}

module.exports = (request, options) => {
  let resolved;
  try {
    resolved = resolveWithFallback(request, options);
  } catch (error) {
    // Some internal RN 0.86+ files only ship .android.js / .ios.js with no .js stub.
    const inReactNative =
      isInsideReactNative(options.basedir) ||
      request === 'react-native' ||
      request.startsWith('react-native/');
    if (!inReactNative) throw error;
    const baseExts = Array.isArray(options.extensions) ? options.extensions : ['.js'];
    const fallbackExts = [...new Set([...baseExts, '.android.js', '.ios.js'])];
    resolved = resolveWithFallback(request, { ...options, extensions: fallbackExts });
  }

  const normalized = resolved.replace(/\\/g, '/');
  const rnMatch = normalized.match(/(?:^|\/)node_modules\/react-native\/((?:Libraries|src)\/.+)\.js$/);
  if (!rnMatch) return resolved;

  const subpath = rnMatch[1];
  if (subpath === 'Libraries/Utilities/Platform') {
    return harmonyPlatformPath;
  }

  // RN 0.86+ ships self-re-exporting .js shims alongside .android.js / .ios.js
  // (e.g. BackHandler, Image, RCTNetworking, BaseViewConfig, PlatformColorValueTypes).
  // Under haste.platforms = ['harmony', 'native'], redirect only those RN internal
  // shims so user & Expo code preserves pure .harmony -> .native fallback.
  const basePath = resolved.slice(0, -3);
  if (
    !fs.existsSync(basePath + '.harmony.js') &&
    !fs.existsSync(basePath + '.native.js') &&
    isSelfReexportStub(resolved)
  ) {
    if (fs.existsSync(basePath + '.android.js')) return basePath + '.android.js';
    if (fs.existsSync(basePath + '.ios.js')) return basePath + '.ios.js';
  }

  return resolved;
};
