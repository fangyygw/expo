"use strict";

exports.__esModule = true;
exports.compileHarmonyModsAsync = compileHarmonyModsAsync;
exports.getPrebuildConfigAsync = getPrebuildConfigAsync;
function _config() {
  const data = require("@expo/config");
  _config = function () {
    return data;
  };
  return data;
}
function _nodeFs() {
  const data = _interopRequireDefault(require("node:fs"));
  _nodeFs = function () {
    return data;
  };
  return data;
}
function _nodePath() {
  const data = _interopRequireDefault(require("node:path"));
  _nodePath = function () {
    return data;
  };
  return data;
}
function _configPlugins() {
  const data = require("@expo/config-plugins");
  _configPlugins = function () {
    return data;
  };
  return data;
}
function _getAutolinkedPackages() {
  const data = require("./getAutolinkedPackages");
  _getAutolinkedPackages = function () {
    return data;
  };
  return data;
}
function _withDefaultPlugins() {
  const data = require("./plugins/withDefaultPlugins");
  _withDefaultPlugins = function () {
    return data;
  };
  return data;
}
function _interopRequireDefault(e) { return e && e.__esModule ? e : { default: e }; }
async function getPrebuildConfigAsync(projectRoot, props) {
  const autolinkedModules = await (0, _getAutolinkedPackages().getAutolinkedPackagesAsync)(projectRoot, props.platforms);
  return getPrebuildConfig(projectRoot, {
    ...props,
    autolinkedModules
  });
}
async function compileHarmonyModsAsync(projectRoot, harmonyProjectRoot) {
  const {
    exp
  } = await getPrebuildConfigAsync(projectRoot, {
    platforms: ['harmony']
  });
  return (0, _configPlugins().compileModsAsync)(exp, {
    projectRoot,
    harmonyProjectRoot,
    platforms: ['harmony']
  });
}
function getPrebuildConfig(projectRoot, {
  platforms,
  bundleIdentifier,
  packageName,
  autolinkedModules
}) {
  // let config: ExpoConfig;
  let {
    exp: config,
    ...rest
  } = (0, _config().getConfig)(projectRoot, {
    skipSDKVersionRequirement: true,
    isModdedConfig: true
  });
  if (autolinkedModules) {
    if (!config._internal) {
      config._internal = {};
    }
    config._internal.autolinkedModules = autolinkedModules;
  }
  if (platforms.includes('harmony')) {
    const permissions = config.harmony?.permissions;
    if (permissions?.length) config = (0, _configPlugins().withHarmonyPermissions)(config, permissions);
    const envRoot = process.env.EXPO_HARMONY_PLUGIN_ROOT;
    let isHarmonyRoot = Boolean(envRoot && envRoot === projectRoot);
    if (!isHarmonyRoot && envRoot) {
      try {
        isHarmonyRoot = _nodeFs().default.realpathSync(envRoot) === _nodeFs().default.realpathSync(projectRoot);
      } catch {
        isHarmonyRoot = false;
      }
    }
    // The original npm packages do not advertise a Harmony platform. Use the
    // companion graph for auto plugins. Explicit run-once plugins take priority.
    if (isHarmonyRoot) {
      let reader;
      try {
        reader = require.resolve('expo/harmony/companion-index.cjs', {
          paths: [projectRoot]
        });
      } catch (error) {
        if (error.code !== 'MODULE_NOT_FOUND') throw error;
      }
      const index = reader && require(reader)(projectRoot);
      if (index) {
        // Non-ACL background task/fetch plugins register ExpoTaskExtension (workScheduler)
        // safely without restricted ACL permissions, matching Android/iOS AUTO_PLUGINS behavior.
        const autoNonPermissionPlugins = new Set(['expo-background-fetch', 'expo-task-manager']);
        for (const name of (0, _withDefaultPlugins().getLegacyExpoPlugins)()) {
          const mod = index.modules[name];
          if (!mod?.plugin || !mod.native) continue;
          // Restricted permissions (e.g. full media-library / contacts access) must be opted into.
          const metadata = require(_nodePath().default.join(mod.dir, 'expo-module.config.json'));
          if (!metadata.harmony?.permissions?.length && !autoNonPermissionPlugins.has(name)) continue;
          config = (0, _configPlugins().withStaticPlugin)(config, {
            plugin: name
          });
        }
        // Auto-apply versioned Expo SDK plugins that have a Harmony companion plugin
        // (e.g. expo-system-ui for backgroundColor/userInterfaceStyle).
        if (index.modules['expo-system-ui']?.plugin) {
          config = (0, _configPlugins().withStaticPlugin)(config, {
            plugin: 'expo-system-ui'
          });
        }
        // Camera's HAR supplies the localized strings. Fill in the metadata
        // after all plugins AND harmony.permissions run, without bringing back opted-out permissions.
        const mods = config.mods?.harmony;
        const apply = mods?.moduleJson5;
        if (index.modules['expo-camera'] && mods && apply) {
          mods.moduleJson5 = async props => {
            const result = await apply(props);
            const module = result.modResults.module;
            for (const item of module?.requestPermissions ?? []) {
              if (item.name !== 'ohos.permission.CAMERA' && item.name !== 'ohos.permission.MICROPHONE') continue;
              item.reason ??= item.name === 'ohos.permission.CAMERA' ? '$string:expo_camera' : '$string:expo_microphone';
              item.usedScene ??= {
                abilities: [module.mainElement ?? module.abilities?.[0]?.name ?? 'EntryAbility'],
                when: 'inuse'
              };
            }
            return result;
          };
        }
      }
    }
    if (platforms.length === 1) return {
      exp: config,
      ...rest
    };
  }

  // Add all built-in plugins first because they should take
  // priority over the unversioned plugins.
  config = (0, _withDefaultPlugins().withVersionedExpoSDKPlugins)(config);
  config = (0, _withDefaultPlugins().withLegacyExpoPlugins)(config);
  if (platforms.includes('ios')) {
    if (!config.ios) config.ios = {};
    config.ios.bundleIdentifier = bundleIdentifier ?? config.ios.bundleIdentifier ?? `com.placeholder.appid`;

    // Add all built-in plugins
    config = (0, _withDefaultPlugins().withIosExpoPlugins)(config, {
      bundleIdentifier: config.ios.bundleIdentifier
    });
  }
  if (platforms.includes('android')) {
    if (!config.android) config.android = {};
    config.android.package = packageName ?? config.android.package ?? `com.placeholder.appid`;

    // Add all built-in plugins
    config = (0, _withDefaultPlugins().withAndroidExpoPlugins)(config, {
      package: config.android.package,
      projectRoot
    });
  }
  return {
    exp: config,
    ...rest
  };
}
//# sourceMappingURL=getPrebuildConfig.js.map