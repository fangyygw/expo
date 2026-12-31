#!/usr/bin/env node
// Unified HarmonyOS verification runner for all 26 non-UI packages:
// CLI, build toolchain, scaffolding, templates, installers, and test tools.
//
// Usage:
//   pnpm harmony:test-tools           # Run all 3 verification phases
//   pnpm harmony:test-tools --fast    # Skip slow upstream-templates npm pack test
//   pnpm harmony:test-tools --pack    # Also verify support-only .tgz archives
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const args = new Set(process.argv.slice(2));
const fast = args.has('--fast');
const verifyPack = args.has('--pack');

const COVERED_PACKAGES = [
  'expo',
  '@expo/cli',
  '@expo/config',
  '@expo/config-plugins',
  '@expo/config-types',
  '@expo/metro-config',
  '@expo/metro-runtime',
  '@expo/prebuild-config',
  'babel-preset-expo',
  'expo-modules-autolinking',
  'create-expo',
  'create-expo-module',
  'expo-module-template',
  '@expo/fingerprint',
  'expo-build-properties',
  'expo-doctor',
  'expo-env-info',
  'expo-module-scripts',
  'patch-project',
  'uri-scheme',
  '@expo/local-build-cache-provider',
  'jest-expo',
  'expo-modules-test-core',
  'expo-test-runner',
  'create-expo-nightly',
  'install-expo-modules',
];

const steps = [
  {
    name: 'Phase 1: Harmony toolchain & CLI node:test suites',
    run() {
      const files = [
        'tools/harmony/cli.test.cjs',
        'tools/harmony/prebuild.test.cjs',
        'tools/harmony/scheme-manifest.test.cjs',
        'tools/harmony/fingerprint.test.cjs',
        'tools/harmony/module-tools.test.cjs',
        'tools/harmony/sdk-tools.test.cjs',
        'tools/harmony/companion.test.cjs',
        'tools/harmony/audit-fixes.test.cjs',
        'tools/harmony/upstream-packages.test.cjs',
        ...(fast ? [] : ['tools/harmony/upstream-templates.test.cjs']),
        'tools/harmony/tools-regression.test.cjs',
      ];
      runCommand(process.execPath, ['--test', '--test-concurrency=1', ...files], root);
    },
  },
  {
    name: 'Phase 2: Package-local Harmony scripts (create-expo & uri-scheme)',
    run() {
      runCommand(
        process.execPath,
        [
          '--test',
          '--test-concurrency=1',
          'packages/create-expo/scripts/test-harmony.cjs',
          'packages/uri-scheme/scripts/harmony.test.cjs',
        ],
        root
      );
    },
  },
  {
    name: 'Phase 3a: @expo/cli Harmony Jest tests',
    run() {
      runJest('packages/@expo/cli', ['harmony']);
    },
  },
  {
    name: 'Phase 3b: @expo/metro-config Harmony Jest tests',
    run() {
      runJest('packages/@expo/metro-config', ['src/__tests__/harmonyAliases-test.ts']);
    },
  },
  {
    name: 'Phase 3c: expo-modules-autolinking Harmony Jest tests',
    run() {
      runJest('packages/expo-modules-autolinking', ['src/platforms/__tests__/harmony-test.ts']);
    },
  },
  {
    name: 'Phase 3d: create-expo-module Jest suite',
    run() {
      runJest('packages/create-expo-module');
    },
  },
  {
    name: 'Phase 3e: create-expo Jest suite',
    run() {
      runJest('packages/create-expo');
    },
  },
  {
    name: 'Phase 3f: install-expo-modules Jest suite',
    run() {
      runJest('packages/install-expo-modules');
    },
  },
  {
    name: 'Phase 3g: expo-doctor Jest suite',
    run() {
      runJest('packages/expo-doctor');
    },
  },
  {
    name: 'Phase 3h: uri-scheme & patch-project Jest suites',
    run() {
      runJest('packages/uri-scheme');
      runJest('packages/patch-project');
    },
  },
  {
    name: 'Phase 3i: @expo/config & @expo/config-plugins Jest suites',
    run() {
      runJest('packages/@expo/config');
      runJest('packages/@expo/config-plugins');
    },
  },
];

if (verifyPack) {
  steps.push({
    name: 'Phase 4: Support .tgz tarball assembly & payload verification',
    run() {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-tools-pack-'));
      const out = path.join(tmp, 'support');
      try {
        runCommand(process.execPath, [path.join(root, 'tools/harmony/pack.cjs'), '--support-only', out], root);
        const manifest = JSON.parse(fs.readFileSync(path.join(out, 'manifest.json'), 'utf8'));
        const listTgz = (file) =>
          new Set(execFileSync('tar', ['tzf', file], { encoding: 'utf8' }).trim().split('\n'));
        const readTgzJson = (file, entry) =>
          JSON.parse(execFileSync('tar', ['xOf', file, entry], { encoding: 'utf8' }));

        const instTgz = path.join(out, manifest['install-expo-modules'].file);
        const instFiles = listTgz(instTgz);
        for (const req of [
          'package/build/index.js',
          'package/bin/install-expo-modules.js',
          'package/bin/harmony.cjs',
          'package/bin/metro.config.js',
          'package/bin/sdk-aliases.json',
        ]) {
          assert.ok(instFiles.has(req), 'install-expo-modules tgz missing ' + req);
        }
        assert.ok(readTgzJson(instTgz, 'package/package.json').dependencies['simple-plist']);

        const nightlyTgz = path.join(out, manifest['create-expo-nightly'].file);
        const nightlyPkg = readTgzJson(nightlyTgz, 'package/package.json');
        assert.equal(nightlyPkg.bin['create-expo-nightly-oh'], 'bin/create-expo-nightly.cjs');
        assert.equal(nightlyPkg.bin['create-expo-nightly'], 'bin/create-expo-nightly.cjs');

        const jestTgz = path.join(out, manifest['jest-expo'].file);
        const jestFiles = listTgz(jestTgz);
        assert.ok(jestFiles.has('package/src/preset/harmonyResolver.js'));
        assert.ok(
          ![...jestFiles].some((f) => f.startsWith('package/tests/') || f === 'package/.eslintrc.js'),
          'jest-expo tgz leaked dev files'
        );
      } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
      }
    },
  });
}

function runCommand(cmd, cmdArgs, cwd) {
  const env = { ...process.env };
  delete env.INIT_CWD;
  delete env.NODE_PATH;
  const res = spawnSync(cmd, cmdArgs, {
    cwd,
    env,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (res.error) throw res.error;
  if (res.status !== 0) {
    throw new Error(`${path.basename(cmd)} exited with code ${res.status}`);
  }
}

function runJest(pkgRelDir, extraArgs = []) {
  const cwd = path.join(root, pkgRelDir);
  runCommand('pnpm', ['exec', 'jest', '--no-cache', '--runInBand', ...extraArgs], cwd);
}

const results = [];
let failed = false;
const totalStart = Date.now();

console.log(
  `Running HarmonyOS verification for ${COVERED_PACKAGES.length} non-UI packages` +
    (fast ? ' (--fast)' : '') +
    (verifyPack ? ' (+ --pack)' : '')
);

for (const step of steps) {
  console.log(`\n==================== ${step.name} ====================`);
  const start = Date.now();
  try {
    step.run();
    results.push({ name: step.name, ok: true, ms: Date.now() - start });
  } catch (error) {
    failed = true;
    console.error(`\n[FAILED] ${step.name}: ${error.message}`);
    results.push({ name: step.name, ok: false, ms: Date.now() - start, error: error.message });
  }
}

console.log('\n==================== Summary ====================');
for (const r of results) {
  const status = r.ok ? 'PASS' : 'FAIL';
  const secs = (r.ms / 1000).toFixed(1).padStart(5) + 's';
  console.log(`  [${status}] ${secs}  ${r.name}`);
}
console.log(
  `\nCovered ${COVERED_PACKAGES.length} packages in ${((Date.now() - totalStart) / 1000).toFixed(1)}s: ${COVERED_PACKAGES.join(', ')}`
);

if (failed) {
  process.exitCode = 1;
}
