'use strict';

export default ({config}) => ({
  ...config,
  // The stock Harmony debug profile cannot install HAPs that request
  // READ_IMAGEVIDEO / WRITE_IMAGEVIDEO, READ_CONTACTS / WRITE_CONTACTS,
  // or READ_PASTEBOARD (system_basic ACL permissions). Enable these fixtures
  // only with a provisioning profile authorized for those permissions.
  plugins: [
    ...(config.plugins ?? []),
    ...(process.env.EXPO_EXAMPLE_MEDIA_LIBRARY_PROFILE === '1'
      ? [['expo-media-library', { granularPermissions: ['photo'] }]]
      : []),
    ...(process.env.EXPO_EXAMPLE_CONTACTS_PROFILE === '1' ? ['expo-contacts'] : []),
    ...(process.env.EXPO_EXAMPLE_CLIPBOARD_PROFILE === '1' ? ['expo-clipboard'] : []),
  ],
  runtimeVersion: process.env.EXPO_RUNTIME_VERSION ?? config.runtimeVersion,
  updates: {
    ...config.updates,
    ...(process.env.EXPO_UPDATES_URL ? {url: process.env.EXPO_UPDATES_URL} : {}),
  }
});
