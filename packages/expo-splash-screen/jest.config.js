const preset = require('expo-module-scripts/jest-preset-plugin');

module.exports = {
  ...preset,
  testPathIgnorePatterns: [...(preset.testPathIgnorePatterns ?? []), '/harmony/'],
};
