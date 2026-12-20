const base = require('expo-module-scripts/jest-preset-plugin');

module.exports = {
  ...base,
  transform: {
    '^.+\\.[jt]sx?$': [
      'babel-jest',
      {
        babelrc: false,
        configFile: require.resolve('expo-module-scripts/babel.config.base'),
      },
    ],
  },
};
