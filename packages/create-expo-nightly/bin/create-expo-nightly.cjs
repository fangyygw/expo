#!/usr/bin/env node
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const args = process.argv.slice(2);
const isUpstream = args.includes('--upstream');

if (isUpstream) {
  const filtered = args.filter((arg) => arg !== '--upstream');
  const result = spawnSync('bun', [path.join(__dirname, '../src/index.ts'), ...filtered], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (result.error) {
    if (result.error.code === 'ENOENT') {
      console.error(
        'Upstream create-expo-nightly requires Bun (https://bun.sh). Omit --upstream to use HarmonyOS mode.'
      );
    } else {
      console.error(result.error.message);
    }
    process.exit(1);
  }
  process.exit(result.status ?? 1);
} else {
  const filtered = args.filter((arg) => arg !== '--harmony');
  const result = spawnSync(process.execPath, [path.join(__dirname, '../harmony.cjs'), ...filtered], {
    stdio: 'inherit',
  });
  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }
  process.exit(result.status ?? 1);
}
