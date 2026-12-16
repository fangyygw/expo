#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');

const pkgRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(pkgRoot, '../..');
const binDir = path.join(pkgRoot, 'bin');

const { registryAliases } = require(path.join(repoRoot, 'tools/harmony/bundled-versions.cjs'));
const scope = process.env.EXPO_HARMONY_NPM_SCOPE || '@expo-rnoh';
const aliases = registryAliases(scope, true);

fs.mkdirSync(binDir, { recursive: true });
fs.writeFileSync(path.join(binDir, 'sdk-aliases.json'), JSON.stringify(aliases, null, 2) + '\n');
fs.copyFileSync(
  path.join(repoRoot, 'template-files/harmony-app/metro.config.js'),
  path.join(binDir, 'metro.config.js')
);
