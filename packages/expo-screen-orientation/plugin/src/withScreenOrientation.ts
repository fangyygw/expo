import assert from 'assert';
import { ExpoConfig } from 'expo/config';
import {
  ConfigPlugin,
  createRunOncePlugin,
  type HarmonyFile,
  InfoPlist,
  withHarmonyModuleJson5,
  withInfoPlist,
} from 'expo/config-plugins';

const pkg = require('../../package.json');

// This value must match the `EXDefaultScreenOrientationMask` string used in `expo-screen-orientation/ios/EXScreenOrientation/EXScreenOrientationViewController.m` (do not change).
export const INITIAL_ORIENTATION_KEY = 'EXDefaultScreenOrientationMask';

const OrientationLock = {
  DEFAULT: 'UIInterfaceOrientationMaskAllButUpsideDown',
  ALL: 'UIInterfaceOrientationMaskAll',
  PORTRAIT: 'UIInterfaceOrientationMaskPortrait',
  PORTRAIT_UP: 'UIInterfaceOrientationMaskPortrait',
  PORTRAIT_DOWN: 'UIInterfaceOrientationMaskPortraitUpsideDown',
  LANDSCAPE: 'UIInterfaceOrientationMaskLandscape',
  LANDSCAPE_LEFT: 'UIInterfaceOrientationMaskLandscapeLeft',
  LANDSCAPE_RIGHT: 'UIInterfaceOrientationMaskLandscapeRight',
};

export const HARMONY_ORIENTATION_LOCK: Record<OrientationMasks, string> = {
  DEFAULT: 'unspecified',
  ALL: 'auto_rotation',
  PORTRAIT: 'auto_rotation_portrait',
  PORTRAIT_UP: 'portrait',
  PORTRAIT_DOWN: 'portrait_inverted',
  LANDSCAPE: 'auto_rotation_landscape',
  LANDSCAPE_LEFT: 'landscape_inverted',
  LANDSCAPE_RIGHT: 'landscape',
};

type OrientationMasks = keyof typeof OrientationLock;

// `initialOrientation` is not public in expo config yet, we just use it as an internal type.
interface ExpoConfigWithInitialOrientation extends ExpoConfig {
  initialOrientation?: OrientationMasks;
}

export type Props = {
  /**
   * The iOS and HarmonyOS initial screen orientation. Accepts `DEFAULT`, `ALL`, `PORTRAIT`, `PORTRAIT_UP`, `PORTRAIT_DOWN`, `LANDSCAPE`, `LANDSCAPE_LEFT`, `LANDSCAPE_RIGHT`.
   * @platform ios
   * @platform harmony
   */
  initialOrientation?: keyof typeof OrientationLock;
};

const withScreenOrientationViewController: ConfigPlugin<Props | void> = (
  config,
  { initialOrientation } = {}
) => {
  config = withInfoPlist(config, (config) => {
    const extendedConfig = {
      ...config,
      initialOrientation,
    };
    config.modResults = setInitialOrientation(extendedConfig, config.modResults);
    return config;
  });
  config = withHarmonyModuleJson5(config, (config) => {
    const extendedConfig = {
      ...config,
      initialOrientation,
    };
    config.modResults = setHarmonyInitialOrientation(extendedConfig, config.modResults);
    return config;
  });
  return config;
};

export function setInitialOrientation(
  config: Pick<ExpoConfigWithInitialOrientation, 'initialOrientation'>,
  infoPlist: InfoPlist
): InfoPlist {
  const initialOrientation = config.initialOrientation;

  if (!initialOrientation) {
    delete infoPlist[INITIAL_ORIENTATION_KEY];
    return infoPlist;
  }

  assert(
    initialOrientation in OrientationLock,
    `Invalid initial orientation "${initialOrientation}" expected one of: ${Object.keys(
      OrientationLock
    ).join(', ')}`
  );

  infoPlist[INITIAL_ORIENTATION_KEY] = OrientationLock[initialOrientation];

  return infoPlist;
}

export function setHarmonyInitialOrientation(
  config: Pick<ExpoConfigWithInitialOrientation, 'initialOrientation'>,
  moduleJson5: HarmonyFile
): HarmonyFile {
  const initialOrientation = config.initialOrientation;
  const moduleSection = moduleJson5.module;
  const abilities: Record<string, any>[] | undefined = Array.isArray(moduleSection?.abilities)
    ? moduleSection.abilities
    : undefined;
  const targetAbility =
    abilities?.find((ability) => ability?.name === moduleSection?.mainElement) ?? abilities?.[0];

  if (!initialOrientation) {
    if (targetAbility) {
      delete targetAbility.orientation;
    }
    return moduleJson5;
  }

  assert(
    initialOrientation in HARMONY_ORIENTATION_LOCK,
    `Invalid initial orientation "${initialOrientation}" expected one of: ${Object.keys(
      HARMONY_ORIENTATION_LOCK
    ).join(', ')}`
  );

  if (targetAbility) {
    targetAbility.orientation = HARMONY_ORIENTATION_LOCK[initialOrientation];
  }

  return moduleJson5;
}

export default createRunOncePlugin(withScreenOrientationViewController, pkg.name, pkg.version);
