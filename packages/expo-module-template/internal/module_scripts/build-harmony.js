#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const { spawnSyncWithAutoShell } = require('./util');
const root = path.resolve(__dirname, '../..');
const harmony = path.join(root, 'harmony');
const profile = JSON.parse(fs.readFileSync(path.join(harmony, 'build-profile.json5'), 'utf8'));
const name = profile.modules[0].name;
const pkg = require('../../package.json');
const read = (file) => JSON.parse(fs.readFileSync(path.join(harmony, file), 'utf8'));
const library = read('library/oh-package.json5');
library.version = pkg.version;
fs.writeFileSync(
  path.join(harmony, 'library/oh-package.json5'),
  JSON.stringify(library, null, 2) + '\n'
);
const project = read('oh-package.json5');
project.version = pkg.version;
fs.writeFileSync(path.join(harmony, 'oh-package.json5'), JSON.stringify(project, null, 2) + '\n');
fs.mkdirSync(path.join(harmony, '.deps'), { recursive: true });
for (const [dep, file] of Object.entries(project.overrides)) {
  const runtime = dep === '@rnoh/react-native-openharmony';
  const id = runtime ? '@react-native-oh/react-native-harmony' : 'expo-modules-core';
  const location = path.dirname(require.resolve(id + '/package.json'));
  const source = path.join(
    location,
    runtime ? 'react_native_openharmony.har' : 'harmony/library.har'
  );
  if (!runtime && !fs.existsSync(source)) {
    // SDK 57 ships the official JS module and embeds its Harmony archive in Expo.
    const sdk = path.dirname(require.resolve('expo/package.json'));
    const catalog = JSON.parse(fs.readFileSync(path.join(sdk, 'harmony/catalog.json'), 'utf8'));
    const spec = catalog.modules['expo-modules-core'];
    if (
      !spec ||
      spec.name !== dep ||
      !/^expo-rnoh-expo-modules-core-\d+\.\d+\.\d+-oh\.\d+\.tgz$/.test(spec.archive)
    )
      throw Error('Missing embedded expo-modules-core');
    const archive = fs.readFileSync(path.join(sdk, 'harmony/companions', spec.archive));
    if (
      'sha512-' + require('node:crypto').createHash('sha512').update(archive).digest('base64') !==
      spec.integrity
    )
      throw Error('Invalid embedded expo-modules-core archive');
    const har = require('node:child_process').execFileSync(
      'tar',
      ['-xzOf', '-', 'package/harmony/library.har'],
      { input: archive, maxBuffer: 32 * 1024 * 1024 }
    );
    fs.writeFileSync(path.join(harmony, file), har);
    continue;
  }
  fs.copyFileSync(source, path.join(harmony, file));
}
for (const [command, args] of [
  ['ohpm', ['install']],
  [
    'hvigorw',
    [
      '--mode',
      'module',
      '-p',
      'module=' + name + '@default',
      '-p',
      'product=default',
      '-p',
      'buildMode=release',
      '--no-daemon',
      'assembleHar',
    ],
  ],
]) {
  const result = spawnSyncWithAutoShell(command, args, { cwd: harmony, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
}
fs.copyFileSync(
  path.join(harmony, 'library/build/default/outputs/default', name + '.har'),
  path.join(harmony, 'library.har')
);
