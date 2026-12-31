#!/usr/bin/env node
// Use the supplied SDK snapshot or create-expo-oh: a React Native nightly alone has no matching RNOH ABI.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

function run(command, argv, options = {}) {
  const result = spawnSync(command, argv, { stdio: 'inherit', ...options });
  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }
  process.exit(result.status ?? 1);
}

function resolveCreateExpoOhBin() {
  const monorepoSibling = path.resolve(__dirname, '../create-expo/bin/create-expo.js');
  if (fs.existsSync(monorepoSibling)) return monorepoSibling;
  try {
    return require.resolve('create-expo-oh/bin/create-expo.js');
  } catch {}
  return null;
}

function main(rawArgs) {
  const args = [...rawArgs];
  if (args.includes('--version') || args.includes('-v') || args.includes('-V')) {
    const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'));
    console.log(pkg.version);
    return;
  }
  if (args.includes('--help') || args.includes('-h')) {
    console.log(
      [
        'Usage: create-expo-nightly-oh <project> [--sdk-dir <HarmonyOS SDK snapshot>] [create-expo options]',
        '',
        'Options:',
        '  --sdk-dir <path>   Use a local HarmonyOS SDK snapshot (or EXPO_HARMONY_SDK_DIR)',
        '  --upstream         Run the upstream React Native nightly script (requires Bun)',
        '  -v, --version      Version number',
        '  -h, --help         Usage info',
        '',
        'Without --sdk-dir, delegates to create-expo-oh for a matched HarmonyOS SDK 57 ABI.',
      ].join('\n')
    );
    return;
  }

  let sdk = process.env.EXPO_HARMONY_SDK_DIR;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--sdk-dir') {
      const next = args[i + 1];
      if (!next || next.startsWith('-')) {
        throw new Error('Expected --sdk-dir <HarmonyOS SDK snapshot>');
      }
      sdk = next;
      args.splice(i, 2);
      break;
    }
    if (arg.startsWith('--sdk-dir=')) {
      const value = arg.slice('--sdk-dir='.length);
      if (!value) {
        throw new Error('Expected --sdk-dir <HarmonyOS SDK snapshot>');
      }
      sdk = value;
      args.splice(i, 1);
      break;
    }
  }

  if (sdk) {
    const entry = path.resolve(sdk, 'create-expo.cjs');
    if (!fs.existsSync(entry)) {
      throw new Error('Invalid HarmonyOS SDK snapshot (missing create-expo.cjs): ' + path.resolve(sdk));
    }
    return run(process.execPath, [entry, ...args]);
  }

  // No local SDK snapshot supplied: delegate cleanly to create-expo-oh so HarmonyOS
  // gets a verified RNOH-compatible SDK 57 project instead of failing.
  console.error(
    'Note: HarmonyOS requires a matched RNOH ABI; delegating to create-expo-oh (pass --sdk-dir <path> for a local SDK snapshot, or --upstream for upstream nightlies).'
  );
  const localBin = resolveCreateExpoOhBin();
  if (localBin) {
    return run(process.execPath, [localBin, ...args]);
  }
  return run('npx', ['--yes', 'create-expo-oh@latest', ...args], {
    shell: process.platform === 'win32',
  });
}

module.exports = { main };
if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(error?.message || String(error));
    process.exitCode = 1;
  }
}
