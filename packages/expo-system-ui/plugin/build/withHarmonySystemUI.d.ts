import { ExpoConfig } from 'expo/config';
import { ConfigPlugin, type HarmonyFile } from 'expo/config-plugins';
export declare const HARMONY_ROOT_VIEW_BACKGROUND_COLOR_KEY = "expo.harmony.rootViewBackgroundColor";
export declare const HARMONY_USER_INTERFACE_STYLE_KEY = "expo.harmony.userInterfaceStyle";
type HarmonySystemUIConfig = Pick<ExpoConfig, 'backgroundColor' | 'userInterfaceStyle'> & {
    harmony?: {
        backgroundColor?: string;
        userInterfaceStyle?: ExpoConfig['userInterfaceStyle'];
    };
};
export declare function getHarmonyRootViewBackgroundColor(config: HarmonySystemUIConfig): string | null;
export declare function getHarmonyUserInterfaceStyle(config: HarmonySystemUIConfig): ExpoConfig['userInterfaceStyle'] | undefined;
export declare function normalizeHarmonyBackgroundColor(backgroundColor: string): string;
export declare function setHarmonySystemUIMetadata(config: HarmonySystemUIConfig, moduleJson5: HarmonyFile): HarmonyFile;
export declare const withHarmonySystemUI: ConfigPlugin;
export {};
