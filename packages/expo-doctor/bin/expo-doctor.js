#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

function isHarmonyProject(targetDir) {
  const dir = path.resolve(targetDir || process.cwd());
  if (fs.existsSync(path.join(dir, 'harmony'))) return true;
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    if (deps['@react-native-oh/react-native-harmony']) return true;
    if (typeof deps.expo === 'string' && deps.expo.includes('@expo-rnoh/expo')) return true;
  } catch {
    // fall through
  }
  try {
    require.resolve('expo/harmony/companion-index.cjs', { paths: [dir] });
    return true;
  } catch {
    return false;
  }
}

const args = process.argv.slice(2);
const hasMetaFlag = args.some((a) => ['--help', '-h', '--version', '-v', '-V'].includes(a));
const targetArg = args.find((a) => !a.startsWith('-'));
const useHarmony =
  (args.includes('--harmony') && !hasMetaFlag) ||
  (!args.includes('--upstream') && !hasMetaFlag && isHarmonyProject(targetArg));

if (useHarmony) {
  const res = spawnSync(process.execPath, [require.resolve('./harmony.cjs'), ...args], {
    stdio: 'inherit',
  });
  if (res.error) {
    console.error(res.error.message);
    process.exit(1);
  }
  process.exit(res.status ?? 0);
} else {
  process.argv = [
    process.argv[0],
    process.argv[1],
    ...args.filter((a) => a !== '--upstream' && a !== '--harmony'),
  ];
  require('../build/index.js');
}
