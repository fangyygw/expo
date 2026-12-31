import 'expo-build-properties';

declare module 'expo-build-properties' {
  export interface PluginConfigTypeHarmony {
    /**
     * Override `compatibleSdkVersion` in HarmonyOS `build-profile.json5` (e.g. `"6.0.1(21)"`).
     */
    compatibleSdkVersion?: string;
    /**
     * Override `targetSdkVersion` in HarmonyOS `build-profile.json5` (e.g. `"6.1.1(24)"`).
     */
    targetSdkVersion?: string;
  }

  export interface PluginConfigType {
    /**
     * Configuration for HarmonyOS native build properties.
     */
    harmony?: PluginConfigTypeHarmony;
  }
}
