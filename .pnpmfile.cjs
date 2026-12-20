'use strict';

// @react-native-ohos/react-native-{worklets,reanimated} declare their pinned
// upstream JS versions in both `dependencies` and `peerDependencies`.
// Dropping those two keys from `peerDependencies` lets them resolve their own
// matching 0.7.1 / 4.2.1 dependencies for HarmonyOS while apps (such as
// expo-example) use RN 0.86-compatible 0.10.1 / 4.5.1 on Android & iOS.
function readPackage(pkg) {
  if (pkg.name === '@react-native-ohos/react-native-worklets' && pkg.peerDependencies) {
    delete pkg.peerDependencies['react-native-worklets'];
  }
  if (pkg.name === '@react-native-ohos/react-native-reanimated' && pkg.peerDependencies) {
    delete pkg.peerDependencies['react-native-reanimated'];
  }
  if (pkg.name === '@react-native-ohos/react-native-gesture-handler' && pkg.peerDependencies) {
    const version = pkg.peerDependencies['react-native-gesture-handler'];
    if (version) {
      delete pkg.peerDependencies['react-native-gesture-handler'];
      pkg.dependencies = { ...pkg.dependencies, 'react-native-gesture-handler': version };
    }
  }
  return pkg;
}

module.exports = {
  hooks: {
    readPackage,
  },
};
