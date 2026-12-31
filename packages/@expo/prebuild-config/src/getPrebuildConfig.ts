import { getConfig } from '@expo/config';
import fs from 'node:fs';
import path from 'node:path';
import {
  compileModsAsync,
  withHarmonyPermissions,
  withStaticPlugin,
  type ModPlatform,
  type ExportedConfig,
} from '@expo/config-plugins';

import { getAutolinkedPackagesAsync } from './getAutolinkedPackages';
import {
  getLegacyExpoPlugins,
  withAndroidExpoPlugins,
  withIosExpoPlugins,
  withLegacyExpoPlugins,
  withVersionedExpoSDKPlugins,
} from './plugins/withDefaultPlugins';

export async function getPrebuildConfigAsync(
  projectRoot: string,
  props: {
    bundleIdentifier?: string;
    packageName?: string;
    platforms: ModPlatform[];
  }
): Promise<ReturnType<typeof getConfig>> {
  const autolinkedModules = await getAutolinkedPackagesAsync(projectRoot, props.platforms);

  return getPrebuildConfig(projectRoot, {
    ...props,
    autolinkedModules,
  });
}

export async function compileHarmonyModsAsync(projectRoot: string, harmonyProjectRoot: string) {
  const { exp } = await getPrebuildConfigAsync(projectRoot, { platforms: ['harmony'] });
  return compileModsAsync(exp, { projectRoot, harmonyProjectRoot, platforms: ['harmony'] });
}

function getPrebuildConfig(
  projectRoot: string,
  {
    platforms,
    bundleIdentifier,
    packageName,
    autolinkedModules,
  }: {
    bundleIdentifier?: string;
    packageName?: string;
    platforms: ModPlatform[];
    autolinkedModules?: string[];
  }
) {
  // let config: ExpoConfig;
  let { exp: config, ...rest } = getConfig(projectRoot, {
    skipSDKVersionRequirement: true,
    isModdedConfig: true,
  });

  if (autolinkedModules) {
    if (!config._internal) {
      config._internal = {};
    }
    config._internal.autolinkedModules = autolinkedModules;
  }

  if (platforms.includes('harmony')) {
    const permissions = config.harmony?.permissions;
    if (permissions?.length) config = withHarmonyPermissions(config, permissions);
    const envRoot = process.env.EXPO_HARMONY_PLUGIN_ROOT;
    let isHarmonyRoot = Boolean(envRoot && envRoot === projectRoot);
    if (!isHarmonyRoot && envRoot) {
      try {
        isHarmonyRoot = fs.realpathSync(envRoot) === fs.realpathSync(projectRoot);
      } catch {
        isHarmonyRoot = false;
      }
    }
    // The original npm packages do not advertise a Harmony platform. Use the
    // companion graph for auto plugins. Explicit run-once plugins take priority.
    if (isHarmonyRoot) {
      let reader: string | undefined;
      try {
        reader = require.resolve('expo/harmony/companion-index.cjs', { paths: [projectRoot] });
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'MODULE_NOT_FOUND') throw error;
      }
      const index = reader && require(reader)(projectRoot);
      if (index) {
        // Non-ACL background task/fetch plugins register ExpoTaskExtension (workScheduler)
        // safely without restricted ACL permissions, matching Android/iOS AUTO_PLUGINS behavior.
        const autoNonPermissionPlugins = new Set(['expo-background-fetch', 'expo-task-manager']);
        for (const name of getLegacyExpoPlugins()) {
          const mod = index.modules[name];
          if (!mod?.plugin || !mod.native) continue;
          // Restricted permissions (e.g. full media-library / contacts access) must be opted into.
          const metadata = require(path.join(mod.dir, 'expo-module.config.json'));
          if (!metadata.harmony?.permissions?.length && !autoNonPermissionPlugins.has(name))
            continue;
          config = withStaticPlugin(config, { plugin: name });
        }
        // Auto-apply versioned Expo SDK plugins that have a Harmony companion plugin
        // (e.g. expo-system-ui for backgroundColor/userInterfaceStyle).
        if (index.modules['expo-system-ui']?.plugin) {
          config = withStaticPlugin(config, { plugin: 'expo-system-ui' });
        }
        // Camera's HAR supplies the localized strings. Fill in the metadata
        // after all plugins AND harmony.permissions run, without bringing back opted-out permissions.
        const mods = (config as ExportedConfig).mods?.harmony;
        const apply = mods?.moduleJson5;
        if (index.modules['expo-camera'] && mods && apply) {
          mods.moduleJson5 = async (props) => {
            const result = await apply(props);
            const module = result.modResults.module;
            for (const item of module?.requestPermissions ?? []) {
              if (
                item.name !== 'ohos.permission.CAMERA' &&
                item.name !== 'ohos.permission.MICROPHONE'
              )
                continue;
              item.reason ??=
                item.name === 'ohos.permission.CAMERA'
                  ? '$string:expo_camera'
                  : '$string:expo_microphone';
              item.usedScene ??= {
                abilities: [module.mainElement ?? module.abilities?.[0]?.name ?? 'EntryAbility'],
                when: 'inuse',
              };
            }
            return result;
          };
        }
      }
    }
    if (platforms.length === 1) return { exp: config, ...rest };
  }

  // Add all built-in plugins first because they should take
  // priority over the unversioned plugins.
  config = withVersionedExpoSDKPlugins(config);
  config = withLegacyExpoPlugins(config);

  if (platforms.includes('ios')) {
    if (!config.ios) config.ios = {};
    config.ios.bundleIdentifier =
      bundleIdentifier ?? config.ios.bundleIdentifier ?? `com.placeholder.appid`;

    // Add all built-in plugins
    config = withIosExpoPlugins(config, {
      bundleIdentifier: config.ios.bundleIdentifier,
    });
  }

  if (platforms.includes('android')) {
    if (!config.android) config.android = {};
    config.android.package = packageName ?? config.android.package ?? `com.placeholder.appid`;

    // Add all built-in plugins
    config = withAndroidExpoPlugins(config, {
      package: config.android.package,
      projectRoot,
    });
  }

  return { exp: config, ...rest };
}
