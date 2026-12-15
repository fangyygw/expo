#!/usr/bin/env node
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { packageDir } = require('./modules.cjs');
const { hostDirectory, signedHapPath } = require('./build-hap.cjs');

const buildFlags = ['--dev-client', '--reset-cache'];
const usage = [
  'Usage: expo build:harmony [--sign | --build-cache] [--reset-cache] [--dev-client]',
  '       expo build:harmony --prepare-only [--dev-client] [--bundle]',
  '       expo prebuild -p harmony [--no-install] [--clean] [--dev-client]',
  '       expo run:harmony [--dev-client] [--reset-cache]',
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
  if (command !== 'run' || !args.every((arg) => buildFlags.includes(arg))) throw new Error(usage);

  function hdc(...params) {
    return exec('hdc', params, { encoding: 'utf8', timeout: 120000 }).trim();
  }
  function singleTarget() {
    const targets = hdc('list', 'targets').split(/\s+/).filter(Boolean);
    if (targets.length !== 1 || targets[0].startsWith('[')) {
      throw new Error('Connect exactly one HarmonyOS device and check "hdc list targets".');
    }
    return targets[0];
  }

  const { exp } = getConfig(app, { isPublicConfig: true, skipPlugins: true });
  const bundleName = exp.harmony?.bundleName || exp.android?.package;
  // hdc shell passes the ability command to the device shell.
  if (typeof bundleName !== 'string' || !/^[A-Za-z][A-Za-z0-9_.]*$/.test(bundleName)) {
    throw new Error('Specify a valid harmony.bundleName in the Expo project config.');
  }
  const destination = hostDirectory(app);
  const target = singleTarget();
  build('build-hap.cjs', ['--sign', ...args]);

  // A build can take several minutes. Do not switch devices if one was reconnected.
  if (singleTarget() !== target)
    throw new Error('HarmonyOS device changed during build. Run again.');
  if (hostDirectory(app) !== destination)
    throw new Error('HarmonyOS project directory changed during build.');
  const hap = signedHapPath(destination);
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
