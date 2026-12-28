import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import path from 'node:path';

import { gradientGeometry } from '../../packages/expo-linear-gradient/src/harmonyGradient';
import { ExpoModuleConfig } from '../../packages/expo-modules-autolinking/src/ExpoModuleConfig';
import {
  resolveModuleAsync,
  generateHarmonyProviderAsync,
} from '../../packages/expo-modules-autolinking/src/platforms/harmony';

test('Harmony linking checks registration names, missing source and collisions', async () => {
  const revision = (name: string) => ({
    name: 'expo-battery',
    version: '1',
    path: path.resolve(__dirname, '../../packages/expo-battery'),
    config: new ExpoModuleConfig({ platforms: ['harmony'], harmony: { modules: [name] } }),
  });
  await assert.rejects(resolveModuleAsync('expo-battery', revision('../bad')), /Invalid Harmony/);
  await assert.rejects(resolveModuleAsync('expo-battery', revision('MissingModule')), /ENOENT/);
  const battery = await resolveModuleAsync('expo-battery', revision('BatteryModule'));
  assert.ok(battery);
  await assert.rejects(generateHarmonyProviderAsync([battery, battery], 'Test.ets'), /Duplicate/);
  await assert.rejects(
    generateHarmonyProviderAsync([battery], 'Test.ets'),
    /Missing expo-modules-core/
  );
});

test('gradient projection preserves partial endpoints and non-square diagonals', () => {
  const vertical = gradientGeometry(200, 100, [0, 0.25], [0, 0.75])!;
  assert.equal(vertical.direction, '180deg');
  assert.equal(vertical.position(0), 0.25);
  assert.equal(vertical.position(0.5), 0.5);
  assert.equal(vertical.position(1), 0.75);
  const diagonal = gradientGeometry(300, 100, [0, 0], [1, 1])!;
  assert.equal(diagonal.position(0), 0);
  assert.equal(diagonal.position(1), 1);
  assert.ok(Math.abs(parseFloat(diagonal.direction) - 108.43494882) < 1e-6);
  assert.equal(gradientGeometry(12, 14, [0, 0], [0, 0]), null);
});

test('provider imports installed libraries without copying implementation files', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'expo-rnoh-autolinking-'));
  try {
    const modules = await Promise.all(
      ['expo-modules-core', 'expo-camera', 'expo-battery'].map(async (name) => {
        const folder = path.resolve(__dirname, '../../packages', name);
        const config = new ExpoModuleConfig(
          JSON.parse(await readFile(path.join(folder, 'expo-module.config.json'), 'utf8'))
        );
        return (await resolveModuleAsync(name, { name, version: '1', config, path: folder }))!;
      })
    );
    const target = path.join(dir, 'ExpoModulesProvider.ets');
    await generateHarmonyProviderAsync(modules, target);
    const provider = await readFile(target, 'utf8');
    assert.match(provider, /from '@expo-rnoh\/expo-battery'/);
    assert.match(provider, /new CameraModule\(context\)/);
    assert.doesNotMatch(provider, /SQLite|LocationModule/);
    assert.match(
      await readFile(path.join(dir, 'ExpoContent.ets'), 'utf8'),
      /from '@expo-rnoh\/expo-camera'/
    );
    assert.deepEqual((await readdir(dir)).sort(), ['ExpoContent.ets', 'ExpoModulesProvider.ets']);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
