#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');
const { validateReport, parseRun, createRunCollector } = require(
  fs.existsSync(path.resolve(__dirname, '../../expo-modules-test-core/harmony.cjs'))
    ? '../../expo-modules-test-core/harmony.cjs'
    : 'expo-modules-test-core/harmony.cjs'
);

function resolveHdc() {
  if (process.env.HDC_PATH && fs.existsSync(process.env.HDC_PATH)) return process.env.HDC_PATH;
  const binName = process.platform === 'win32' ? 'hdc.exe' : 'hdc';
  const sdkHome = process.env.DEVECO_SDK_HOME;
  const candidates = [
    sdkHome && path.join(sdkHome, 'default/openharmony/toolchains', binName),
    sdkHome && path.join(sdkHome, 'toolchains', binName),
    '/Applications/DevEco-Studio.app/Contents/sdk/default/openharmony/toolchains/hdc',
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return binName;
}

function runHdc(hdcBin, target, params) {
  const fullArgs = target ? ['-t', target, ...params] : params;
  const result = spawnSync(hdcBin, fullArgs, {
    encoding: 'utf8',
    timeout: 20000,
    maxBuffer: 32 * 1024 * 1024,
  });
  return {
    ok: !result.error && result.status === 0,
    stdout: (result.stdout || '').trim(),
    stderr: (result.stderr || '').trim(),
    error: result.error,
    status: result.status,
  };
}

function requireHdc(hdcBin, target, params) {
  const res = runHdc(hdcBin, target, params);
  if (!res.ok) {
    const detail = res.error?.message || res.stderr || res.stdout || `exit code ${res.status}`;
    throw new Error(`hdc ${params.join(' ')} failed: ${detail}`);
  }
  return res.stdout;
}

async function main(args) {
  const normalizedArgs = args.map((arg) => (arg === '-V' ? '--version' : arg));
  const { values } = require('node:util').parseArgs({
    args: normalizedArgs,
    options: {
      harmony: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean', short: 'v' },
      report: { type: 'string' },
      expected: { type: 'string' },
      bundle: { type: 'string' },
      session: { type: 'string' },
      target: { type: 'string', short: 't' },
    },
  });
  if (values.version) {
    const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../package.json'), 'utf8'));
    return console.log(pkg.version);
  }
  if (values.help)
    return console.log(
      'expo-test-runner --harmony (--report results.json --expected N | --bundle com.example.app --session ID [--target <device>])'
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
  // Validate the session format before invoking hdc or launching the test app.
  const collect = createRunCollector(values.session);
  const hdcBin = resolveHdc();
  const targets = requireHdc(hdcBin, null, ['list', 'targets'])
    .split(/\s+/)
    .filter((entry) => entry && entry !== '[Empty]');
  let target = values.target || null;
  if (target) {
    if (!targets.includes(target))
      throw new Error(`HarmonyOS device "${target}" is not connected (found: ${targets.join(', ') || 'none'})`);
  } else if (targets.length !== 1) {
    throw new Error('Connect one HarmonyOS device (or specify --target <id>)');
  } else {
    target = targets[0];
  }
  const launch = requireHdc(hdcBin, target, [
    'shell',
    'aa',
    'start',
    '-b',
    values.bundle,
    '-a',
    'EntryAbility',
  ]);
  if (!launch.includes('start ability successfully'))
    throw new Error('Cannot start test app: ' + launch);
  const deadline = Date.now() + 180000;
  while (Date.now() < deadline) {
    await delay(1500);
    const pidRes = runHdc(hdcBin, target, ['shell', 'pidof', values.bundle]);
    if (!pidRes.ok || !pidRes.stdout) continue;
    const pids = pidRes.stdout.split(/\s+/).filter((token) => /^\d+$/.test(token));
    if (pids.length === 0) continue;
    const pid = pids[0];
    const logRes = runHdc(hdcBin, target, ['shell', 'hilog', '-x', '-P', pid]);
    if (!logRes.ok || !logRes.stdout) continue;
    const result = parseRun(collect(pid, logRes.stdout), values.session);
    if (result) return console.log(JSON.stringify(result));
  }
  throw new Error('No complete results for the requested session');
}
module.exports = { main };
if (require.main === module)
  main(process.argv.slice(2)).catch((e) => {
    console.error(e?.message || String(e));
    process.exitCode = 1;
  });
