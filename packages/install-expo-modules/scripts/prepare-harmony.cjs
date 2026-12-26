#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');

const pkgRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(pkgRoot, '../..');
const binDir = path.join(pkgRoot, 'bin');

const { installerVersions, npmScope } = require(path.join(repoRoot, 'tools/harmony/bundled-versions.cjs'));
const scope = process.env.EXPO_HARMONY_NPM_SCOPE || npmScope;
const aliases = installerVersions(scope);

fs.mkdirSync(binDir, { recursive: true });
fs.writeFileSync(path.join(binDir, 'sdk-aliases.json'), JSON.stringify(aliases, null, 2) + '\n');
fs.copyFileSync(
  path.join(repoRoot, 'template-files/harmony-app/metro.config.js'),
  path.join(binDir, 'metro.config.js')
);
