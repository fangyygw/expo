const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { prebuild } = require('../../packages/@expo/cli/src/run/harmony/prebuild.cjs');

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-prebuild-harmony-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const dest = path.join(root, 'harmony');
  const mark = path.join(dest, '.expo-rnoh-generated');
  const custom = path.join(dest, 'MyScreen.ets');
  const calls = [];
  function build(app, flags, { destination }) {
    assert.equal(root, app);
    assert.equal(dest, destination);
    calls.push(flags);
    fs.mkdirSync(dest, { recursive: true });
    fs.writeFileSync(mark, 'create-expo\n');
  }
  return { root, dest, mark, custom, build, calls };
}
test('prebuild selects the public directory and does not run the bundler with --no-install', (t) => {
  const { root, build, calls, custom } = fixture(t);
  prebuild(root, ['--no-install'], build);
  fs.writeFileSync(custom, 'keep');
  prebuild(root, ['--dev-client'], build);
  assert.deepEqual(calls, [['--prepare-only'], ['--prepare-only', '--bundle', '--dev-client']]);
  assert.equal(fs.readFileSync(custom, 'utf8'), 'keep');
});
test('clean preserves a full backup and restores the last project on errors', (t) => {
  const { root, build, custom, dest } = fixture(t);
  prebuild(root, [], build);
  fs.writeFileSync(custom, 'original');
  assert.throws(
    () =>
      prebuild(root, ['--clean'], (...args) => {
        build(...args);
        fs.writeFileSync(custom, 'failed');
        throw new Error('link failed');
      }),
    /link failed/
  );
  assert.equal(fs.readFileSync(custom, 'utf8'), 'original');
  prebuild(root, ['--clean', '--no-install'], build);
  assert.ok(fs.existsSync(dest));
  assert.ok(!fs.existsSync(custom));
  const cache = path.join(root, '.expo');
  assert.ok(
    fs.readdirSync(cache).some((d) => fs.existsSync(path.join(cache, d, 'harmony', 'MyScreen.ets')))
  );
});
test('prebuild refuses to adopt existing native projects and redirected paths', (t) => {
  const { root, build, calls, dest, mark, custom } = fixture(t);
  fs.mkdirSync(dest);
  fs.writeFileSync(custom, 'keep');
  for (const flags of [[], ['--clean']])
    assert.throws(() => prebuild(root, flags, build), /unmanaged/);
  fs.symlinkSync(custom, mark);
  assert.throws(() => prebuild(root, ['--clean'], build), /link/);
  assert.equal(fs.readFileSync(custom, 'utf8'), 'keep');
  assert.deepEqual(calls, []);
});
