#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');
const { validateReport, parseRun, createRunCollector } = require(
  fs.existsSync(path.resolve(__dirname, '../../expo-modules-test-core/harmony.cjs'))
    ? '../../expo-modules-test-core/harmony.cjs'
    : 'expo-modules-test-core/harmony.cjs'
);

async function main(args) {
  const { values } = require('node:util').parseArgs({
    args,
    options: {
      harmony: { type: 'boolean' },
      help: { type: 'boolean' },
      report: { type: 'string' },
      expected: { type: 'string' },
      bundle: { type: 'string' },
      session: { type: 'string' },
    },
  });
  if (values.help)
    return console.log(
      'expo-test-runner --harmony (--report results.json --expected N | --bundle com.example.app --session ID)'
    );
  if (values.report) {
    const count = validateReport(
      JSON.parse(fs.readFileSync(values.report, 'utf8')),
      Number(values.expected)
    );
    return console.log('Validated HarmonyOS report, passed ' + count);
  }
  if (!/^[a-zA-Z][\w.]+$/.test(values.bundle || '') || !values.session)
    throw new Error('Specify --report and --expected, or --bundle and --session');
  const hdc = (...params) =>
    execFileSync('hdc', params, {
      encoding: 'utf8',
      timeout: 20000,
      maxBuffer: 32 * 1024 * 1024,
    }).trim();
  const targets = hdc('list', 'targets').split(/\s+/);
  if (targets.length !== 1 || !targets[0] || targets[0] === '[Empty]')
    throw new Error('Connect one HarmonyOS device');
  if (
    !hdc('shell', 'aa', 'start', '-b', values.bundle, '-a', 'EntryAbility').includes(
      'start ability successfully'
    )
  )
    throw new Error('Cannot start test app');
  const deadline = Date.now() + 180000;
  const collect = createRunCollector(values.session);
  while (Date.now() < deadline) {
    await delay(1500);
    const pid = hdc('shell', 'pidof', values.bundle);
    if (!/^\d+$/.test(pid)) continue;
    const result = parseRun(collect(pid, hdc('shell', 'hilog', '-x', '-P', pid)), values.session);
    if (result) return console.log(JSON.stringify(result));
  }
  throw new Error('No complete results for the requested session');
}
module.exports = { main };
if (require.main === module)
  main(process.argv.slice(2)).catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
