import { requireNativeModule } from 'expo-modules-core';

export * from 'expo-dev-menu';
const client = requireNativeModule<{
  isDevelopmentBuild(): boolean;
  getCurrentProject(): string | null;
  returnToLauncher(): Promise<void>;
}>('ExpoDevClient');

export const isDevelopmentBuild = () => client.isDevelopmentBuild();
export const getCurrentProject = () => client.getCurrentProject();
export const returnToLauncher = () => client.returnToLauncher();
