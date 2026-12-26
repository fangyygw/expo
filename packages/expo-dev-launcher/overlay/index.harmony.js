import { requireNativeModule } from 'expo-modules-core';

const launcher = requireNativeModule('ExpoDevLauncher');
export function isAvailable() {
  return launcher.isAvailable();
}
export function loadApp(url) {
  return launcher.loadApp(url);
}
export function getRecentApps() {
  return launcher.getRecentApps();
}
