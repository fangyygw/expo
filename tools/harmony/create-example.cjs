// Keep the original battery example command on the same code path as the other templates.
const fs = require('node:fs');
const path = require('node:path');
const dir = process.argv[2];
if (!dir) throw new Error('Usage: node create-example.cjs <new-directory>');
if (fs.existsSync(dir))
  throw new Error('Choose a new directory to avoid overwriting an application');
require('./create-expo.cjs')([
  path.resolve(dir),
  '--template',
  'battery',
  '--bundle-name',
  'dev.expo.harmonybattery',
  '--no-install',
  '--no-agents-md',
  '--no-git',
]);
