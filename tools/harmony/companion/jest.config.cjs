const path = require('node:path');
const root = path.resolve(__dirname, '../../..');
const app = path.join(root, 'apps/expo-example');
require('./local.cjs')(app);
module.exports = {
  rootDir: root,
  roots: Object.values(require('./modules.json')).map((key) => path.join(root, 'packages', key)),
  testEnvironment: 'node',
  resolver: require.resolve('./test-resolver.cjs'),
  testMatch: [
    '<rootDir>/packages/{*,@expo/*}/plugin/src/__tests__/*-test.ts',
    '<rootDir>/packages/{*,@expo/*}/overlay/src/**/__tests__/*test.{js,ts}',
  ],
  transformIgnorePatterns: ['/node_modules/(?![.]pnpm/|@expo/ui/|expo-[^/]+/)'],
  moduleDirectories: [
    'node_modules',
    path.join(app, 'node_modules'),
    path.join(root, 'packages/expo-module-scripts/node_modules'),
    path.join(root, 'packages/jest-expo/node_modules'),
  ],
  transform: { '^.+\\.tsx?$': '<rootDir>/tools/harmony/companion/transform.cjs' },
  modulePathIgnorePatterns: ['/oh_modules/', '/node/build/', '/harmony/library/build/'],
};
