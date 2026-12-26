// These diagnostic APIs exist only in the Harmony companions.
export const launcher = (): typeof import('expo-dev-launcher') => require('expo-dev-launcher');
export const diagnostics = (): typeof import('@expo/log-box/diagnostics') =>
  require('@expo/log-box/diagnostics');
export const widgets = (): typeof import('expo-widgets/build/widgetRuntime') =>
  require('expo-widgets/build/widgetRuntime');
