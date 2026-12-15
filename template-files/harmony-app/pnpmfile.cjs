// The RNOH adapters declare the same JS runtime as a dependency and a peer.
// pnpm otherwise replaces the pinned dependency with the Android/iOS peer.
module.exports = {
  hooks: {
    readPackage(pkg) {
      for (const name of ['react-native-worklets', 'react-native-reanimated']) {
        if (
          pkg.name === '@react-native-ohos/' + name &&
          pkg.dependencies?.[name] &&
          pkg.peerDependencies?.[name] === pkg.dependencies[name]
        ) {
          delete pkg.peerDependencies[name];
          if (name === 'react-native-reanimated' && pkg.dependencies[name] === '4.2.1') {
            pkg.dependencies['react-native-worklets'] = '0.7.1';
          }
        }
      }
      return pkg;
    },
  },
};
