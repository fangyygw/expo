const preset = require('../jest-expo/harmony/jest-preset');
module.exports = {
  ...preset,
  moduleNameMapper: {
    ...preset.moduleNameMapper,
    '^expo/virtual/(.*)$': '<rootDir>/../expo/virtual/$1',
  },
  testMatch: ['**/__tests__/*.harmony.test.js'],
};
