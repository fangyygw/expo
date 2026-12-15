"use strict";

exports.__esModule = true;
exports.withHarmonyAppJson5 = void 0;
exports.withHarmonyBaseMods = withHarmonyBaseMods;
exports.withHarmonyOhPackage = exports.withHarmonyModuleJson5 = exports.withHarmonyEntryOhPackage = exports.withHarmonyBuildProfile = void 0;
exports.withHarmonyPermissions = withHarmonyPermissions;
function _jsonFile() {
  const data = _interopRequireDefault(require("@expo/json-file"));
  _jsonFile = function () {
    return data;
  };
  return data;
}
function _path() {
  const data = _interopRequireDefault(require("path"));
  _path = function () {
    return data;
  };
  return data;
}
function _createBaseMod() {
  const data = require("./createBaseMod");
  _createBaseMod = function () {
    return data;
  };
  return data;
}
function _withMod() {
  const data = require("./withMod");
  _withMod = function () {
    return data;
  };
  return data;
}
function _interopRequireDefault(e) { return e && e.__esModule ? e : { default: e }; }
const files = {
  moduleJson5: 'entry/src/main/module.json5',
  appJson5: 'AppScope/app.json5',
  buildProfile: 'build-profile.json5',
  ohPackage: 'oh-package.json5',
  entryOhPackage: 'entry/oh-package.json5'
};
function intercept(mod) {
  return (config, action) => (0, _withMod().withMod)(config, {
    platform: 'harmony',
    mod,
    action
  });
}
const withHarmonyModuleJson5 = exports.withHarmonyModuleJson5 = intercept('moduleJson5');
const withHarmonyAppJson5 = exports.withHarmonyAppJson5 = intercept('appJson5');
const withHarmonyBuildProfile = exports.withHarmonyBuildProfile = intercept('buildProfile');
const withHarmonyOhPackage = exports.withHarmonyOhPackage = intercept('ohPackage');
const withHarmonyEntryOhPackage = exports.withHarmonyEntryOhPackage = intercept('entryOhPackage');
function withHarmonyPermissions(config, permissions) {
  return withHarmonyModuleJson5(config, config => {
    const module = config.modResults.module ??= {};
    const requests = module.requestPermissions ??= [];
    for (const name of permissions) {
      if (typeof name !== 'string' || !name.trim()) throw new Error('Invalid HarmonyOS permission');
      if (!requests.some(request => request.name === name)) requests.push({
        name
      });
    }
    return config;
  });
}
function withHarmonyBaseMods(config, props = {}) {
  for (const modName of ['dangerous', 'finalized']) {
    const provider = (0, _createBaseMod().createBaseMod)({
      methodName: 'withHarmonyBaseMods',
      platform: 'harmony',
      modName,
      getFilePath: () => '',
      read: () => ({}),
      write: () => {}
    });
    config = provider(config, props);
  }
  for (const [modName, file] of Object.entries(files)) {
    const provider = (0, _createBaseMod().createBaseMod)({
      methodName: 'withHarmonyBaseMods',
      platform: 'harmony',
      modName,
      isIntrospective: true,
      getFilePath: ({
        modRequest
      }) => _path().default.join(modRequest.platformProjectRoot, file),
      async read(filePath, {
        modRequest
      }) {
        if (modRequest.ignoreExistingNativeFiles) return {};
        try {
          return await _jsonFile().default.readAsync(filePath, {
            json5: true
          });
        } catch (error) {
          if (modRequest.introspect && error.code === 'ENOENT') return {};
          throw error;
        }
      },
      async write(filePath, {
        modRequest,
        modResults
      }) {
        if (!modRequest.introspect) await _jsonFile().default.writeAsync(filePath, modResults);
      }
    });
    config = provider(config, props);
  }
  return config;
}

//# sourceMappingURL=harmony-plugins.js.map