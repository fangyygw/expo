import {
  AndroidConfig,
  ConfigPlugin,
  IOSConfig,
  createRunOncePlugin,
  withHarmonyModuleJson5,
} from 'expo/config-plugins';

const pkg = require('../../package.json');
const LOCATION_USAGE = 'Allow $(PRODUCT_NAME) to access your location';

export type Props = {
  /**
   * Whether to add location permissions to `AndroidManifest.xml`, `Info.plist`, and HarmonyOS `module.json5`.
   * @default false
   */
  requestLocationPermission?: boolean;
  /**
   * A string to set the `NSLocationWhenInUseUsageDescription` permission message.
   * @default "Allow $(PRODUCT_NAME) to access your location"
   * @platform ios
   */
  locationPermission?: string;
};

type HarmonyPermissionEntry = {
  name: string;
  reason?: string;
  usedScene?: {
    abilities: string[];
    when: 'inuse' | 'always';
  };
};

function upsertHarmonyPermission(
  requests: HarmonyPermissionEntry[],
  entry: HarmonyPermissionEntry
) {
  const existing = requests.find((item) => item.name === entry.name);
  if (!existing) {
    requests.push(entry);
    return;
  }
  if (entry.reason && !existing.reason) {
    existing.reason = entry.reason;
  }
  if (entry.usedScene && !existing.usedScene) {
    existing.usedScene = entry.usedScene;
  }
}

export const withHarmonyMapsLocation: ConfigPlugin = (config) => {
  return withHarmonyModuleJson5(config, (modConfig) => {
    const moduleConfig = (modConfig.modResults.module ??= {});
    const abilities: Record<string, any>[] = (moduleConfig.abilities ??= []);
    const mainElement: string = moduleConfig.mainElement ?? abilities[0]?.name ?? 'EntryAbility';
    const entryAbility = abilities.find((a) => a.name === mainElement) ?? abilities[0];
    const abilityName: string = entryAbility?.name ?? mainElement;
    const requests: HarmonyPermissionEntry[] = (moduleConfig.requestPermissions ??= []);

    upsertHarmonyPermission(requests, {
      name: 'ohos.permission.APPROXIMATELY_LOCATION',
      reason: '$string:expo_approximately_location',
      usedScene: { abilities: [abilityName], when: 'inuse' },
    });
    upsertHarmonyPermission(requests, {
      name: 'ohos.permission.LOCATION',
      reason: '$string:expo_location',
      usedScene: { abilities: [abilityName], when: 'inuse' },
    });

    return modConfig;
  });
};

const withMapsLocation: ConfigPlugin<Props | void> = (
  config,
  { requestLocationPermission, locationPermission } = {}
) => {
  // Don't add the permissions if requestLocationPermission is not set explicity
  if (!requestLocationPermission) {
    return config;
  }
  IOSConfig.Permissions.createPermissionsPlugin({
    NSLocationWhenInUseUsageDescription: LOCATION_USAGE,
  })(config, {
    NSLocationWhenInUseUsageDescription: locationPermission,
  });

  config = AndroidConfig.Permissions.withPermissions(config, [
    'android.permission.ACCESS_COARSE_LOCATION',
    'android.permission.ACCESS_FINE_LOCATION',
  ]);

  return withHarmonyMapsLocation(config);
};

export default createRunOncePlugin(withMapsLocation, pkg.name, pkg.version);
