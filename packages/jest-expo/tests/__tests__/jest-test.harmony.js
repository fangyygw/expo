it('resolves Harmony files and passes the platform to Babel', () => {
  expect(require('../default-extension').OS).toEqual(['harmony']);
  expect(process.env.EXPO_OS).toBe('harmony');
  expect(require('expo-modules-core').Platform.OS).toBe('harmony');
});
