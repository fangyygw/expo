// Verify installed tarballs outside the monorepo, with no workspace modules on the search path.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '../..');
const dist = path.join(root, '.expo/harmony-release');
const manifest = JSON.parse(fs.readFileSync(path.join(dist, 'manifest.json'), 'utf8'));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-consumer-'));
const env = {
  ...process.env,
  DEVECO_SDK_HOME: process.env.DEVECO_SDK_HOME || '/Applications/DevEco-Studio.app/Contents/sdk',
};
delete env.NODE_PATH;
const run = (command, args) => execFileSync(command, args, { cwd: dir, env, stdio: 'inherit' });
const write = (file, data) =>
  fs.writeFileSync(path.join(dir, file), JSON.stringify(data, null, 2) + '\n');
const names = [
  'expo-modules-core',
  'expo-battery',
  'expo-file-system',
  'expo-font',
  'expo-image-loader',
  'expo-image',
  'expo-video',
  'expo-audio',
  'expo-contacts',
  'expo-calendar',
  'expo-media-library',
  'expo-sqlite',
  'unimodules-app-loader',
  'expo-task-manager',
  'expo-location',
  'expo-notifications',
  'expo-json-utils',
  'expo-manifests',
  'expo-structured-headers',
  'expo-updates-interface',
  'expo-updates',
];
try {
  const deps = {};
  for (const name of names) {
    const item = manifest[name];
    const target = path.join(dir, 'node_modules', name);
    fs.mkdirSync(target, { recursive: true });
    run('tar', ['-xzf', path.join(dist, item.file), '--strip-components', '1', '-C', target]);
    assert.ok(
      fs
        .readFileSync(path.join(target, 'harmony/library.har'))
        .equals(fs.readFileSync(path.join(dist, item.native.file)))
    );
    deps[item.native.name] = './node_modules/' + name + '/harmony/library.har';
  }
  write('package.json', {
    name: 'expo-rnoh-test-consumer',
    version: '1.0.0',
    private: true,
    dependencies: Object.fromEntries(names.map((name) => [name, manifest[name].alias])),
  });
  const template = path.resolve(__dirname, '../../packages/@expo/cli/src/run/harmony/library');
  for (const file of [
    'hvigor',
    'hvigorfile.ts',
    'AppScope',
    'build-profile.json5',
    'library/build-profile.json5',
    'library/hvigorfile.ts',
  ]) {
    fs.cpSync(path.join(template, file), path.join(dir, file), { recursive: true });
  }
  fs.mkdirSync(path.join(dir, 'library/src/main'), { recursive: true });
  const rnoh = path.join(
    root,
    'apps/expo-example/node_modules/@react-native-oh/react-native-harmony/react_native_openharmony.har'
  );
  fs.copyFileSync(rnoh, path.join(dir, 'rnoh.har'), fs.constants.COPYFILE_FICLONE);
  write('oh-package.json5', {
    name: 'consumer',
    version: '1.0.0',
    modelVersion: '5.0.0',
    dependencies: { 'battery-consumer': './library' },
    overrides: { ...deps, '@rnoh/react-native-openharmony': './rnoh.har' },
  });
  write('library/oh-package.json5', {
    name: 'battery-consumer',
    version: '1.0.0',
    main: 'Index.ets',
    dependencies: Object.fromEntries(Object.entries(deps).map(([key, file]) => [key, '.' + file])),
  });
  write('library/src/main/module.json5', {
    module: { name: 'library', type: 'har', deviceTypes: ['default'] },
  });
  fs.writeFileSync(
    path.join(dir, 'library/Index.ets'),
    `import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { BatteryModule } from '@expo-rnoh/expo-battery';
import { FileSystemModule } from '@expo-rnoh/expo-file-system';
import { FontLoaderModule } from '@expo-rnoh/expo-font';
import { ImageModule } from '@expo-rnoh/expo-image';
import { VideoModule } from '@expo-rnoh/expo-video';
import { AudioModule } from '@expo-rnoh/expo-audio';
import { ContactsNextModule } from '@expo-rnoh/expo-contacts';
import { CalendarNextModule } from '@expo-rnoh/expo-calendar';
import { MediaLibraryNextModule } from '@expo-rnoh/expo-media-library';
import { SQLiteModule } from '@expo-rnoh/expo-sqlite';
import { TaskManagerModule } from '@expo-rnoh/expo-task-manager';
import { LocationModule } from '@expo-rnoh/expo-location';
import { NotificationScheduler } from '@expo-rnoh/expo-notifications';
import { UpdatesModule } from '@expo-rnoh/expo-updates';

export function createBattery(context: ExpoModuleContext): ExpoModule {
  return new BatteryModule(context);
}

export function createMediaModules(context: ExpoModuleContext): ExpoModule[] {
  return [new FileSystemModule(context), new FontLoaderModule(context), new ImageModule(context),
    new VideoModule(context), new AudioModule(context), new MediaLibraryNextModule(context)];
}
export function createSystemModules(context: ExpoModuleContext): ExpoModule[] {
  return [new ContactsNextModule(context), new CalendarNextModule(context), new SQLiteModule(context),
    new TaskManagerModule(context), new LocationModule(context), new NotificationScheduler(context),
    new UpdatesModule(context)];
}
`
  );
  run('ohpm', ['install']);
  run('hvigorw', [
    '--mode',
    'module',
    '-p',
    'module=library@default',
    '-p',
    'product=default',
    '-p',
    'buildMode=release',
    '--no-daemon',
    'assembleHar',
  ]);
  assert.ok(
    fs.statSync(path.join(dir, 'library/build/default/outputs/default/library.har')).size > 0
  );
  console.log('PASS isolated release consumer using', names.length, 'packaged HARs');
} finally {
  if (process.env.EXPO_KEEP_HAR_PROJECT) console.log(dir);
  else fs.rmSync(dir, { recursive: true, force: true });
}
