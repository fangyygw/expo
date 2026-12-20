import {
  ConfigPlugin,
  createRunOncePlugin,
  IOSConfig,
  withHarmonyModuleJson5,
  withPodfileProperties,
} from 'expo/config-plugins';

const pkg = require('../../package.json');
const MOTION_USAGE = 'Allow $(PRODUCT_NAME) to access your device motion';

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

const withHarmonySensors: ConfigPlugin<{ motionPermission?: string | false }> = (
  config,
  { motionPermission }
) => {
  return withHarmonyModuleJson5(config, (config) => {
    const moduleConfig = (config.modResults.module ??= {});
    const abilities: Record<string, any>[] = (moduleConfig.abilities ??= []);
    const mainElement: string = moduleConfig.mainElement ?? abilities[0]?.name ?? 'EntryAbility';
    const entryAbility = abilities.find((a) => a.name === mainElement) ?? abilities[0];
    const abilityName: string = entryAbility?.name ?? mainElement;
    const requests: HarmonyPermissionEntry[] = (moduleConfig.requestPermissions ??= []);

    upsertHarmonyPermission(requests, { name: 'ohos.permission.ACCELEROMETER' });
    upsertHarmonyPermission(requests, { name: 'ohos.permission.GYROSCOPE' });

    if (motionPermission !== false) {
      upsertHarmonyPermission(requests, {
        name: 'ohos.permission.ACTIVITY_MOTION',
        reason: '$string:expo_activity_motion',
        usedScene: { abilities: [abilityName], when: 'inuse' },
      });
    }

    return config;
  });
};

export type Props = {
  /**
   * A string to set the `NSMotionUsageDescription` permission message, or `false` to disable.
   * On HarmonyOS, setting this to `false` skips declaring `ohos.permission.ACTIVITY_MOTION`.
   * @default "Allow $(PRODUCT_NAME) to access your device motion"
   * @platform ios
   */
  motionPermission?: string | false;
};

const withSensors: ConfigPlugin<Props | void> = (config, { motionPermission } = {}) => {
  if (motionPermission === false) {
    config = withPodfileProperties(config, (config) => {
      config.modResults.MOTION_PERMISSION = 'false';
      return config;
    });
  }

  config = IOSConfig.Permissions.createPermissionsPlugin({
    NSMotionUsageDescription: MOTION_USAGE,
  })(config, {
    NSMotionUsageDescription: motionPermission,
  });

  return withHarmonySensors(config, { motionPermission });
};

export default createRunOncePlugin(withSensors, pkg.name, pkg.version);
