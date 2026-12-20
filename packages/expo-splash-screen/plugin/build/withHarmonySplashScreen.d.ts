import { ConfigPlugin } from 'expo/config-plugins';
import { HarmonySplashConfig, Props } from './types';
export declare const HARMONY_SPLASH_COLOR_NAME = "expo_splash_background";
export declare const HARMONY_SPLASH_ICON_NAME = "expo_splash_icon";
export declare function normalizeHarmonyColor(color: string, label?: string): string;
export declare function applyHarmonySplashResourcesAsync(splash: HarmonySplashConfig, projectRoot: string, harmonyProjectRoot: string): Promise<void>;
export declare const withHarmonySplashScreen: ConfigPlugin<Props>;
