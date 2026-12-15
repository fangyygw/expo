// Archive the foreground evidence from a separate, ordinary HAP. Link only matching
// summaries to a prior assertion run. Never treat these as one build or one run.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const tools = path.join(root, '.expo/harmony-tools');
const dest = path.join(root, '.expo/harmony-evidence');
const host = require('./build-hap.cjs').hostDirectory(path.join(root, 'apps/expo-example'));
const hap = path.join(host, 'entry/build/default/outputs/default/entry-default-signed.hap');
const report = JSON.parse(fs.readFileSync(path.join(host, 'results.json'), 'utf8'));
const created = fs.statSync(hap).mtimeMs;
const read = (name) => {
  const file = path.join(tools, name);
  assert.ok(fs.statSync(file).mtimeMs >= created, 'Stale evidence ' + name);
  return fs.readFileSync(file, 'utf8').trim();
};
const screen = (name) => {
  const file = path.join(tools, name + '.jpeg');
  assert.ok(fs.statSync(file).mtimeMs >= created, 'Stale capture ' + name);
  fs.copyFileSync(file, path.join(dest, name + '.jpeg'));
};
const config = JSON.parse(
  execFileSync('unzip', ['-p', hap, 'resources/rawfile/app.config'], { encoding: 'utf8' })
);
assert.ok(!config.extra?.harmonyVerificationId, 'Expected ordinary app');
const navigation = read('final-ui-back.log');
const homeCount = Number(read('final-ui-start.log'));
const summary = read('final-ui-summary.log');
const count = (state) => report.rows.filter((row) => row.status === state).length;
const n = report.rows.length;
assert.equal(homeCount, report.modules);
assert.match(navigation, /PASS left edge, right edge, system back key/);
assert.equal(
  summary,
  '检查结束 ' +
    n +
    '/' +
    n +
    ' · PASS ' +
    count('PASS') +
    ' · FAIL ' +
    count('FAIL') +
    ' · 条件不足 ' +
    count('BLOCKED')
);
const sha256 = createHash('sha256').update(fs.readFileSync(hap)).digest('hex');
const evidence = {
  assertionsSha256: report.sha256,
  sha256,
  timestamp: fs.statSync(path.join(tools, 'summary.jpeg')).mtime.toISOString(),
  navigation,
  homeCount,
  summary,
};
fs.mkdirSync(dest, { recursive: true });
if (process.argv.includes('--router')) {
  const router = read('router-guard-device.log');
  assert.match(router, /^PASS tabs$/m);
  assert.match(router, /^PASS split$/m);
  for (const name of ['demo', 'count', 'path', 'return', 'split', 'detail'])
    screen('nested-' + name);
  evidence.router = true;
}
for (const name of [
  'home',
  'verification',
  'navigation-case',
  'navigation-module',
  'navigation-home',
  'summary',
])
  screen(name);
fs.writeFileSync(path.join(dest, 'ordinary.json'), JSON.stringify(evidence, null, 2) + '\n');
console.log(summary);
