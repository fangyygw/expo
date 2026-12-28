// Upstream expo-dev-client aggregates expo-dev-launcher and expo-dev-menu without
// registering a standalone native module. Keep a marker export so the HAR builds
// cleanly and HarmonyOS autolinking detects expo-dev-client.
export const EXPO_DEV_CLIENT_PACKAGE: string = 'expo-dev-client';
