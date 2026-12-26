const base = require('../../tools/harmony/companion/jest.config.cjs');

module.exports = {
  ...base,
  testMatch: ['<rootDir>/packages/expo-ui/overlay/src/**/__tests__/*.harmony.test.js'],
};
