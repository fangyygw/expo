import { requireNativeModule } from 'expo-modules-core';
export * from 'expo-dev-menu';
const client = requireNativeModule('ExpoDevClient');
export const isDevelopmentBuild = () => client.isDevelopmentBuild();
export const getCurrentProject = () => client.getCurrentProject();
export const returnToLauncher = () => client.returnToLauncher();
//# sourceMappingURL=DevClient.harmony.js.map