#!/usr/bin/env node
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

function isHarmonyProject(dir) {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
    if (pkg.dependencies?.['@react-native-oh/react-native-harmony']) return true;
    const expoSpec = pkg.dependencies?.expo;
    if (typeof expoSpec === 'string' && expoSpec.includes('@expo-rnoh/expo')) return true;
  } catch {}
  try {
    const appJson = JSON.parse(fs.readFileSync(path.join(dir, 'app.json'), 'utf8'));
    if (appJson?.expo?.harmony) return true;
  } catch {}
  return false;
}

function findProjectArg(args) {
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--sdk-dir') {
      i++;
      continue;
    }
    if (arg.startsWith('-')) continue;
    return path.resolve(arg);
  }
  return process.cwd();
}

const args = process.argv.slice(2);
const isUpstream = args.includes('--upstream');
const isInfoFlag =
  args.includes('--help') ||
  args.includes('-h') ||
  args.includes('--version') ||
  args.includes('-v') ||
  args.includes('-V');
const hasHarmonyFlag =
  args.includes('--harmony') ||
  args.some((arg) => arg === '--sdk-dir' || arg.startsWith('--sdk-dir='));
const useHarmony =
  !isUpstream &&
  (hasHarmonyFlag || (!isInfoFlag && isHarmonyProject(findProjectArg(args))));

if (useHarmony) {
  const result = spawnSync(
    process.execPath,
    [require.resolve('./harmony.cjs'), ...args],
    { stdio: 'inherit' }
  );
  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }
  process.exit(result.status ?? 1);
} else {
  if (isUpstream) {
    process.argv = [
      process.argv[0],
      process.argv[1],
      ...args.filter((arg) => arg !== '--upstream'),
    ];
  }
  require('../build/index.js');
}
