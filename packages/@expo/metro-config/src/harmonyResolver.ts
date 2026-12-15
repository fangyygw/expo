import type { ConfigT } from '@expo/metro/metro-config';
import path from 'path';
import resolveFrom from 'resolve-from';

type Resolver = NonNullable<ConfigT['resolver']['resolveRequest']>;

// Keep the RNOH-specific component bindings in the SDK so apps can use
// getDefaultConfig() unchanged, including with pnpm's separate package roots.
export function createHarmonyResolver(projectRoot: string, resolve: Resolver): Resolver {
  const manifest = resolveFrom.silent(
    projectRoot,
    '@react-native-ohos/react-native-screens/package.json'
  );
  const screens = manifest && require(manifest).version === '4.9.1' ? path.dirname(manifest) : null;
  return (context, name, platform) => {
    if (platform === 'harmony') {
      const origin = context.originModulePath;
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
    }
    return resolve(context, name, platform);
  };
}
