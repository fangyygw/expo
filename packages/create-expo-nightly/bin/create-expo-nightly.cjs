#!/usr/bin/env node
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const args = process.argv.slice(2);
const isHarmony =
  args.includes('--harmony') ||
  args.includes('--sdk-dir') ||
  Boolean(process.env.EXPO_HARMONY_SDK_DIR);

if (isHarmony) {
  const filtered = args.filter((arg) => arg !== '--harmony');
  execFileSync(process.execPath, [path.join(__dirname, '../harmony.cjs'), ...filtered], {
    stdio: 'inherit',
  });
} else {
  execFileSync('bun', [path.join(__dirname, '../src/index.ts'), ...args], {
    stdio: 'inherit',
  });
}
