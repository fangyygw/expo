// Exercise the migrated tests in the same isolated module graph as expo-example.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '../../..');
const run = (...args) => execFileSync(process.execPath, args, { cwd: root, stdio: 'inherit' });
const files = fs
  .globSync(
    [
      'tools/harmony/*.test.cjs',
      ...Object.values(require('./modules.json')).flatMap((key) => [
        'packages/' + key + '/overlay/src/__tests__/*.test.cjs',
        'packages/' + key + '/scripts/*.test.cjs',
      ]),
    ],
    { cwd: root }
  )
  .sort();
run('--test', '--test-concurrency=1', ...files);
for (const file of ['jest.config.cjs', 'router-jest.config.cjs']) {
  // Invoke the workspace bin so Jest inherits pnpm's module lookup paths.
  execFileSync(
    'pnpm',
    ['exec', 'jest', '--config', path.join(__dirname, file), '--runInBand', '--no-cache'],
    { cwd: root, stdio: 'inherit' }
  );
}
