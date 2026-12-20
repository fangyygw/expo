import { ExpoConfig } from 'expo/config';
import { ConfigPlugin, type HarmonyFile, InfoPlist } from 'expo/config-plugins';
export declare const INITIAL_ORIENTATION_KEY = "EXDefaultScreenOrientationMask";
declare const OrientationLock: {
    DEFAULT: string;
    ALL: string;
    PORTRAIT: string;
    PORTRAIT_UP: string;
    PORTRAIT_DOWN: string;
    LANDSCAPE: string;
    LANDSCAPE_LEFT: string;
    LANDSCAPE_RIGHT: string;
};
export declare const HARMONY_ORIENTATION_LOCK: Record<OrientationMasks, string>;
type OrientationMasks = keyof typeof OrientationLock;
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
export declare function setInitialOrientation(config: Pick<ExpoConfigWithInitialOrientation, 'initialOrientation'>, infoPlist: InfoPlist): InfoPlist;
export declare function setHarmonyInitialOrientation(config: Pick<ExpoConfigWithInitialOrientation, 'initialOrientation'>, moduleJson5: HarmonyFile): HarmonyFile;
declare const _default: ConfigPlugin<void | Props>;
export default _default;
