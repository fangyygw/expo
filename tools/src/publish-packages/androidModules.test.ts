import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { it } from 'node:test';

import { getPublicationCommands, nativeDependency } from './androidModules';
import { isReleasePackage } from './releaseScope';
import { missingNativeDependencies } from './tasks/ensureBareExpoDependencies';
import { getListOfPackagesAsync } from '../Packages';
import { Task, TaskRunner } from '../TasksRunner';

const sdkPackage = (name: string, alias: string) => ({
  packageName: name,
  packageJson: { name, version: '57.0.1-oh.1', harmony: { alias }, scripts: {} },
});

it('uses the same import names in the Android host and the Gradle task paths', () => {
  const expo = sdkPackage('@expo-rnoh/expo', 'expo');
  const ui = sdkPackage('@expo-rnoh/ui', '@expo/ui');
  const constants = sdkPackage('@expo-rnoh/expo-constants', 'expo-constants');
  assert.deepEqual(
    [
      ...missingNativeDependencies(
        [expo, ui, constants, constants],
        { expo: 'workspace:@expo-rnoh/expo@*' },
        { '@expo/ui': 'workspace:@expo-rnoh/ui@*' }
      ),
    ],
    [['expo-constants', 'workspace:@expo-rnoh/expo-constants@*']]
  );
  const config = { name: 'test', platforms: ['android' as const] };
  assert.deepEqual(getPublicationCommands(expo, config), [':expo:expoPublish']);
  assert.deepEqual(getPublicationCommands(ui, config), [':expo-ui:expoPublish']);
  assert.deepEqual(getPublicationCommands(constants, config), [':expo-constants:expoPublish']);
  assert.deepEqual(
    getPublicationCommands(constants, {
      ...config,
      android: { name: 'custom', projects: [{ name: 'custom' }, { name: 'second' }] },
    }),
    [':custom:expoPublish', ':second:expoPublish']
  );
});

it('keeps one Gradle project per Android library across the release set', async () => {
  const native = (await getListOfPackagesAsync()).filter(
    (pkg) =>
      isReleasePackage(pkg) &&
      pkg.expoModuleConfig?.platforms.includes('android') &&
      nativeDependency(pkg).name !== 'expo-module-template'
  );
  const commands = native.flatMap((pkg) => getPublicationCommands(pkg, pkg.expoModuleConfig!));
  assert.equal(new Set(commands).size, commands.length);
  assert.ok(commands.includes(':expo-constants:expoPublish'));
  assert.ok(commands.includes(':expo-modules-core:expoPublish'));
  assert.ok(commands.every((cmd) => !cmd.startsWith(':expo-rnoh-')));
});

it('resumes a failed Android build with the selected packages, not the empty initial array', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-publish-checkpoint-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const selected = ['@expo-rnoh/expo', '@expo-rnoh/expo-constants'];
  type Args = [string[]];
  let attempts = 0;
  let selections = 0;
  const select = new Task<Args>('select', async () => {
    selections++;
    return [selected];
  });
  const build = new Task<Args>({ name: 'android', dependsOn: [select] }, async (packages) => {
    assert.deepEqual(packages, selected);
    if (++attempts === 1) throw new Error('Gradle failed');
  });
  const backupFilePath = path.join(dir, 'backup.json');
  const runner = new TaskRunner<Args, { names: string[] }>({
    tasks: [build],
    backupFilePath,
    createBackupData: (_, names) => ({ names }),
    restoreBackup: (backup, packages) => {
      packages.push(...backup.data!.names);
    },
  });
  await assert.rejects(runner.runAsync([]));
  assert.deepEqual(JSON.parse(fs.readFileSync(backupFilePath, 'utf8')).data.names, selected);
  await runner.runAsync([]);
  assert.equal(selections, 1);
  assert.equal(attempts, 2);
  assert.equal(fs.existsSync(backupFilePath), false);
});
