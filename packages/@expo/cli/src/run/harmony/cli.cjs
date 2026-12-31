#!/usr/bin/env node
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { packageDir } = require('./modules.cjs');
const { hostDirectory, signedHapPath } = require('./build-hap.cjs');
const { metroPort, reverseMetroPort } = require('./metro.cjs');

const buildFlags = [
  '--dev-client',
  '--reset-cache',
  '--no-install',
  '--no-build-cache',
  '--variant=debug',
  '--variant=debugOptimized',
  '--variant=release',
  '--abi=arm64-v8a',
  '--abi=x86_64',
];
const usage = [
  'Usage: expo build:harmony [--sign | --build-cache] [--reset-cache] [--dev-client]',
  '       expo build:harmony --prepare-only [--dev-client] [--bundle]',
  '       expo prebuild -p harmony [--no-install] [--clean] [--dev-client]',
  '       expo run:harmony [--variant debug|debugOptimized|release] [--device] [--binary <hap>]',
  '       expo build:harmony --module <name>',
].join('\n');

function projectConfig(app, options) {
  return require(packageDir(app, '@expo/config')).getConfig(app, options);
}

function main(
  [command, ...args],
  { app = process.cwd(), exec = execFileSync, getConfig = projectConfig } = {}
) {
  function build(tool, params) {
    exec(process.execPath, [path.join(__dirname, tool), app, ...params], { stdio: 'inherit' });
  }
  if (
    command === 'prebuild' &&
    args.every((arg) => ['--no-install', '--dev-client', '--clean'].includes(arg))
  ) {
    return require('./prebuild.cjs').prebuild(app, args);
  }
  if (command === 'prepare' && args.every((arg) => ['--dev-client', '--bundle'].includes(arg))) {
    return build('build-hap.cjs', ['--prepare-only', ...args]);
  }
  if (
    command === 'build' &&
    args.every((arg) => arg === '--sign' || arg === '--build-cache' || buildFlags.includes(arg))
  ) {
    return build('build-hap.cjs', args);
  }
  if (command === 'module' && args.length === 1) {
    return build('build-library.cjs', ['--module', args[0]]);
  }
  if (
    command !== 'run' ||
    !args.every(
      (arg) =>
        buildFlags.includes(arg) ||
        arg === '--emulator' ||
        /^--(metro-port|device|app-id|binary)=.+$/.test(arg)
    )
  ) {
    throw new Error(usage);
  }
  const port = metroPort(args);
  const emulator = args.includes('--emulator');
  const value = (prefix) => args.find((arg) => arg.startsWith(prefix))?.slice(prefix.length);
  const selected = value('--device=');
  const binary = value('--binary=');
  if (
    binary &&
    (path.extname(binary) !== '.hap' || !fs.statSync(binary, { throwIfNoEntry: false })?.isFile())
  ) {
    throw new Error('Expected a signed .hap file at ' + binary);
  }

  function hdc(...params) {
    return exec('hdc', params, { encoding: 'utf8', timeout: 120000 }).trim();
  }
  function singleTarget() {
    const targets = hdc('list', 'targets')
      .split(/\s+/)
      .filter((s) => s && !s.startsWith('['));
    if (selected) {
      if (!targets.includes(selected))
        throw new Error('Selected HarmonyOS device is not connected. Check hdc list targets.');
      return selected;
    }
    if (targets.length !== 1 || targets[0].startsWith('[')) {
      throw new Error('Connect exactly one HarmonyOS device and check "hdc list targets".');
    }
    return targets[0];
  }

  const { exp } = getConfig(app, { isPublicConfig: true, skipPlugins: true });
  const bundleName = value('--app-id=') || exp.harmony?.bundleName || exp.android?.package;
  // hdc shell passes the ability command to the device shell.
  if (typeof bundleName !== 'string' || !/^[A-Za-z][A-Za-z0-9_.]*$/.test(bundleName)) {
    throw new Error('Specify a valid harmony.bundleName in the Expo project config.');
  }
  const destination = binary ? null : hostDirectory(app);
  const target = singleTarget();
  if (!binary)
    build('build-hap.cjs', [
      emulator ? '--emulator' : '--sign',
      ...args.filter((arg) => buildFlags.includes(arg) || arg.startsWith('--metro-port=')),
    ]);

  // A build can take several minutes. Do not switch devices if one was reconnected.
  if (singleTarget() !== target)
    throw new Error('HarmonyOS device changed during build. Run again.');
  if (!binary && hostDirectory(app) !== destination)
    throw new Error('HarmonyOS project directory changed during build.');
  if (port) {
    reverseMetroPort(hdc, target, port);
    console.log('› HarmonyOS Metro via hdc on port ' + port + ' (Fast Refresh)');
  }
  const hap =
    binary ||
    (emulator
      ? path.join(destination, 'entry/build/default/outputs/default/entry-default-unsigned.hap')
      : signedHapPath(destination));
  // Replacing a live emulator app can deliver the old window's termination
  // to a newly started EntryAbility. Finish teardown before replacing the HAP.
  if (emulator) {
    const running = () => /^\d+(?:\s+\d+)*$/.test(hdc('-t', target, 'shell', 'pidof', bundleName));
    if (running()) {
      hdc('-t', target, 'shell', 'aa', 'force-stop', bundleName);
      const deadline = Date.now() + 5000;
      while (running()) {
        if (Date.now() >= deadline)
          throw new Error('The previous emulator app is still running. Try again.');
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 150);
      }
    }
  }
  const installed = hdc('-t', target, 'install', '-r', hap);
  if (!installed.includes('install bundle successfully')) {
    throw new Error('HAP installation failed. ' + installed);
  }
  const started = hdc('-t', target, 'shell', 'aa', 'start', '-b', bundleName, '-a', 'EntryAbility');
  if (!started.includes('start ability successfully')) {
    throw new Error('EntryAbility launch failed. ' + started);
  }
  return 'Installed and started ' + bundleName + '.';
}

if (require.main === module) {
  try {
    const message = main(process.argv.slice(2));
    if (message) console.log(message);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { main };
