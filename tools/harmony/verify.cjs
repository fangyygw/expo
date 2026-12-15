// Opt-in physical device checks for the example. No grants, uninstall or lock-screen input.
const { execFileSync } = require('node:child_process');
const { createHash, randomUUID } = require('node:crypto');
const fs = require('node:fs');
const { createRunCollector } = require('../../packages/expo-modules-test-core/harmony.cjs');
const path = require('node:path');
const { setTimeout: pause } = require('node:timers/promises');
const root = path.resolve(__dirname, '../..');
const app = path.join(root, 'apps/expo-example');
const bundle = require(path.join(app, 'app.json')).expo.harmony.bundleName;
const output = require('./build-hap.cjs').hostDirectory(app);
const hap = path.join(output, 'entry/build/default/outputs/default/entry-default-signed.hap');
const assertionsOnly = process.argv.includes('--assertions-only');
const reuse = process.argv.includes('--built-hap');
const session = reuse
  ? JSON.parse(
      fs.readFileSync(path.join(output, 'entry/src/main/resources/rawfile/app.config'), 'utf8')
    ).extra?.harmonyVerificationId
  : randomUUID();
if (!session) throw new Error('No verification ID in prebuilt app');
function hdc(...args) {
  return execFileSync('hdc', args, {
    encoding: 'utf8',
    timeout: 60000,
    maxBuffer: 32 * 1024 * 1024,
  }).trim();
}
function build(tool, ...args) {
  execFileSync(process.execPath, [path.join(__dirname, tool), ...args], {
    cwd: root,
    stdio: 'inherit',
    env: {
      ...process.env,
      EXPO_PUBLIC_HARMONY_VERIFY: '1',
      EXPO_PUBLIC_HARMONY_ASSERTIONS_ONLY: assertionsOnly ? '1' : '0',
      EXPO_HARMONY_RUN_ID: session,
    },
  });
}
function deviceUI(mode) {
  return execFileSync('python3', [path.join(__dirname, 'device.py'), mode], {
    cwd: root,
    encoding: 'utf8',
    timeout: 120000,
  }).trim();
}
async function verify() {
  const targets = hdc('list', 'targets').split(/\s+/).filter(Boolean);
  if (targets.length !== 1 || targets[0] === '[Empty]')
    throw new Error('Connect one HarmonyOS device.');
  if (!reuse && !process.argv.includes('--use-built-hars')) build('build-library.cjs', app);
  // Metro may reuse the home screen compiled with a different assertions-only flag.
  if (!reuse) build('build-hap.cjs', app, '--sign', '--reset-cache');
  const entry = path.join(output, 'entry/src/main/resources/rawfile/index.js');
  const js = execFileSync('unzip', ['-p', hap, 'resources/rawfile/index.js'], {
    maxBuffer: 128 * 1024 * 1024,
  });
  const config = JSON.parse(
    execFileSync('unzip', ['-p', hap, 'resources/rawfile/app.config'], { encoding: 'utf8' })
  );
  if (!js.equals(fs.readFileSync(entry)) || config.extra?.harmonyVerificationId !== session)
    throw new Error('Verification bundle mismatch');
  const sha256 = createHash('sha256').update(fs.readFileSync(hap)).digest('hex');
  if (!hdc('install', '-r', hap).includes('install bundle successfully'))
    throw new Error('Install failed');
  if (
    !hdc('shell', 'aa', 'start', '-b', bundle, '-a', 'EntryAbility').includes(
      'start ability successfully'
    )
  )
    throw new Error('Start failed');
  const navigation = assertionsOnly ? undefined : deviceUI('--back');
  if (!assertionsOnly && !navigation.includes('PASS left edge, right edge, system back key'))
    throw new Error('Missing navigation checks');
  if (navigation) console.log(navigation);
  const homeCount = assertionsOnly ? undefined : Number(deviceUI('--start'));
  const started = Date.now();
  const collect = createRunCollector(session);
  while (Date.now() - started < 180000) {
    await pause(1500);
    const pid = hdc('shell', 'pidof', bundle);
    if (!/^\d+$/.test(pid)) continue;
    const logs = collect(pid, hdc('shell', 'hilog', '-x', '-P', pid));
    const marker = 'EXPO_CHECK_BEGIN ' + session + ' ';
    const start = logs.lastIndexOf(marker);
    if (start < 0) continue;
    const log = logs.slice(start + marker.length);
    const [expected, modules, components] = log.split(/\s+/, 3).map(Number);
    const end = log.match(/EXPO_CHECK_END (\d+)/);
    if (!end) continue;
    const rows = Array.from(
      log.matchAll(/EXPO_CHECK (PASS|FAIL|BLOCKED) ([a-z0-9-]+) \/ (F-\d+-\d+)/g),
      ([, status, module, id]) => ({ module, id, status })
    );
    if (
      !expected ||
      expected !== Number(end[1]) ||
      rows.length !== expected ||
      new Set(rows.map((r) => r.module + '/' + r.id)).size !== expected
    )
      throw new Error('Missing or duplicate results');
    if (!assertionsOnly && homeCount !== modules)
      throw new Error('Home screen module count mismatch');
    // Keep the actual assertion run available if foreground verification is interrupted.
    // The process still exits unsuccessfully unless the visible summary also matches.
    const destination = path.join(output, 'results.json');
    const inventory = log.match(/EXPO_EXPORT_TOTAL (\d+) (\d+) (\d+) (\d+) (\d+) (\d+)/);
    if (!inventory) throw new Error('Missing export inventory');
    const [entries, declared, found, errors, absent, indirect] = inventory.slice(1).map(Number);
    const unloaded = Array.from(log.matchAll(/EXPO_EXPORT_IMPORT (\S+)/g), (m) => m[1]);
    const missing = Array.from(log.matchAll(/EXPO_EXPORT_MISSING (\S+)/g), (m) => m[1]);
    if (unloaded.length !== errors || missing.length !== absent || found > declared)
      throw new Error('Incomplete export inventory');
    const evidence = {
      inventory: { entries, declared, found, unloaded, missing, indirect },
      sha256,
      timestamp: new Date().toISOString(),
      modules,
      components,
      rows,
      navigation,
    };
    let result;
    if (assertionsOnly) {
      result = { ...evidence, assertionsOnly: true };
      console.log('Assertion-only mode. No foreground UI or navigation verified.');
    } else {
      fs.writeFileSync(
        destination,
        JSON.stringify({ ...evidence, screenPending: true }, null, 2) + '\n'
      );
      const summary = deviceUI('--summary');
      const total = (status) => rows.filter((row) => row.status === status).length;
      const wanted = `检查结束 ${expected}/${expected} · PASS ${total('PASS')} · FAIL ${total('FAIL')} · 条件不足 ${total('BLOCKED')}`;
      if (summary !== wanted) throw new Error('UI result mismatch: ' + summary);
      result = { ...evidence, ui: { homeCount, summary, navigation } };
    }
    fs.writeFileSync(destination, JSON.stringify(result, null, 2) + '\n');
    const failed = rows.filter((r) => r.status !== 'PASS');
    console.log('Passed', rows.length - failed.length, '/', expected, 'Report', destination);
    if (failed.length) {
      console.log(failed);
      process.exitCode = 1;
    }
    return;
  }
  throw new Error('No complete verification run for this package');
}
verify().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
