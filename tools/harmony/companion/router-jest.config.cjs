const path = require('node:path');
const repo = path.resolve(__dirname, '../../..');
const app = path.join(repo, 'apps/expo-example');
const { watchPlugins, ...native } = require('../../../packages/jest-expo/ios/jest-preset');
require('./local.cjs')(app);
for (const config of Object.values(native.transform)) {
  if (Array.isArray(config) && config[0] === 'babel-jest') {
    config[0] = require.resolve('babel-jest', { paths: [path.join(repo, 'packages/jest-expo')] });
    Object.assign(config[1], {
      presets: [require.resolve('../../../packages/babel-preset-expo')],
      babelrc: false,
      configFile: false,
    });
  }
}
module.exports = {
  ...native,
  rootDir: repo,
  roots: ['<rootDir>/packages/expo-router/overlay'],
  testMatch: ['<rootDir>/packages/expo-router/overlay/src/**/__tests__/*.test.*.ts?(x)'],
  resolver: require.resolve('./test-resolver.cjs'),
  moduleDirectories: [
    'node_modules',
    path.join(app, 'node_modules'),
    path.join(repo, 'packages/expo-module-scripts/node_modules'),
    path.join(repo, 'packages/jest-expo/node_modules'),
  ],
};
