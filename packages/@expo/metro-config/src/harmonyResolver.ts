import type { ConfigT } from '@expo/metro/metro-config';
import fs from 'fs';
import { createRequire } from 'module';
import path from 'path';
import resolveFrom from 'resolve-from';

type Resolver = NonNullable<ConfigT['resolver']['resolveRequest']>;

// Read the installed manifest through the import alias. Node's exports field
// may hide both package.json and the root entry (subpath-only packages).
export function getHarmonyAliases(projectRoot: string, names: string[]) {
  const aliases: Record<string, string> = {};
  const fromProject = createRequire(path.resolve(projectRoot, 'package.json'));
  for (const name of names) {
    if (!/^(?:@[\w.-]+\/)?[\w-][\w.-]*$/.test(name)) continue;
    let file = resolveFrom.silent(projectRoot, name + '/package.json');
    if (!file) {
      for (const dir of fromProject.resolve.paths(name) ?? []) {
        const candidate = path.join(dir, name, 'package.json');
        if (fs.statSync(candidate, { throwIfNoEntry: false })?.isFile()) {
          file = candidate;
          break;
        }
      }
    }
    if (!file) continue;
    const installed = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (
      typeof installed.name === 'string' &&
      installed.name !== name &&
      installed.harmony?.alias === name
    ) {
      aliases[installed.name] = fs.realpathSync(path.dirname(file));
    }
  }
  return aliases;
}

// Keep the RNOH-specific component bindings in the SDK so apps can use
// getDefaultConfig() unchanged, including with pnpm's separate package roots.
export function createHarmonyResolver(
  projectRoot: string,
  resolve: Resolver,
  harmonyAliases: Record<string, string> = {}
): Resolver {
  const manifest = resolveFrom.silent(
    projectRoot,
    '@react-native-ohos/react-native-screens/package.json'
  );
  const screens = manifest && require(manifest).version === '4.9.1' ? path.dirname(manifest) : null;
  const harmonyAssetRegistryRaw = resolveFrom.silent(
    projectRoot,
    '@react-native-oh/react-native-harmony/Libraries/Image/AssetRegistry.harmony'
  );
  const harmonyAssetRegistry = harmonyAssetRegistryRaw
    ? fs.realpathSync(harmonyAssetRegistryRaw)
    : null;
  const hasHarmonyAliases = Object.keys(harmonyAliases).length > 0;
  return (context, name, platform) => {
    if (platform !== 'harmony') {
      return typeof context.resolveRequest === 'function'
        ? context.resolveRequest(context, name, platform)
        : resolve(context, name, platform);
    }
    const origin = context.originModulePath;
    if (
      harmonyAssetRegistry &&
      /^@react-native\/assets-registry\/registry(\.js)?$/.test(name) &&
      origin !== harmonyAssetRegistry &&
      origin !== harmonyAssetRegistryRaw
    ) {
      let isSelf = false;
      if (origin) {
        try {
          isSelf = fs.realpathSync(origin) === harmonyAssetRegistry;
        } catch {}
      }
      if (!isSelf) {
        return { type: 'sourceFile', filePath: harmonyAssetRegistry };
      }
    }
    if (
      screens &&
      /ScreenContentWrapperNativeComponent(?:\.ts)?$/.test(name) &&
      /[/\\]react-native-screens[/\\]/.test(origin)
    ) {
      return {
        type: 'sourceFile',
        filePath: path.join(screens, 'src/specs/ScreenContentWrapperNativeComponent.ts'),
      };
    }
    // 4.9.1's JS serializes this prop as a string. Its Fabric binder expects bool.
    if (
      screens &&
      name === '../utils' &&
      path.dirname(origin) === path.join(screens, 'src/components')
    ) {
      return { type: 'sourceFile', filePath: require.resolve('./harmonyScreenProps') };
    }
    if (
      name.endsWith('/Libraries/Renderer/shims/ReactNative') &&
      origin.includes('react-native-gesture-handler')
    ) {
      return {
        type: 'sourceFile',
        filePath: resolveFrom(
          projectRoot,
          '@react-native-oh/react-native-harmony/Libraries/Renderer/shims/ReactFabric'
        ),
      };
    }
    const harmonyContext = hasHarmonyAliases
      ? {
          ...context,
          extraNodeModules: {
            ...context.extraNodeModules,
            ...harmonyAliases,
          },
        }
      : context;
    return resolve(harmonyContext, name, platform);
  };
}
