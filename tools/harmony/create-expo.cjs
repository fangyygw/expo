#!/usr/bin/env node
// Run the same CLI installed by npm, pinned to this local distribution.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { createHash } = require('node:crypto');
const { execFileSync, spawnSync } = require('node:child_process');

function create(args) {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'manifest.json'), 'utf8'));
  const pkg = manifest['create-expo'];
  if (!pkg || !/^npm\/[a-z0-9._-]+\.tgz$/.test(pkg.file))
    throw new Error('Missing create-expo archive');
  const file = fs.realpathSync(path.join(__dirname, pkg.file));
  if (
    !file.startsWith(__dirname + path.sep) ||
    createHash('sha256').update(fs.readFileSync(file)).digest('hex') !== pkg.sha256
  )
    throw new Error('create-expo archive checksum mismatch');
  const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-rnoh-create-'));
  try {
    execFileSync('tar', ['xzf', file, '-C', stage]);
    const result = spawnSync(
      process.execPath,
      [path.join(stage, 'package/bin/create-expo.js'), ...args],
      {
        stdio: 'inherit',
        env: { ...process.env, EXPO_HARMONY_SDK_DIR: __dirname },
      }
    );
    if (result.error) throw result.error;
    process.exitCode = result.status ?? 1;
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}

if (require.main === module) create(process.argv.slice(2));
module.exports = create;
