#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');

function isHarmonyProject(cwd) {
  if (fs.existsSync(path.join(cwd, 'harmony'))) return true;
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(cwd, 'package.json'), 'utf8'));
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    return Boolean(deps['@react-native-oh/react-native-harmony']);
  } catch {
    return false;
  }
}

const args = process.argv.slice(2);
const useHarmony =
  args.includes('--harmony') ||
  (!args.includes('--upstream') && !args.includes('--help') && !args.includes('-h') && isHarmonyProject(process.cwd()));

if (useHarmony) {
  require('node:child_process').execFileSync(
    process.execPath,
    [require.resolve('./harmony.cjs'), ...args],
    { stdio: 'inherit' }
  );
} else require('../build/index.js');
