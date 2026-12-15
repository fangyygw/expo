import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import path from 'node:path';

import { Blob } from '../../packages/expo-blob/src/ExpoBlob.harmony';
import { createHarmonyObjects } from '../../packages/expo-modules-core/src/HarmonyObjects';
import { gradientGeometry } from '../../packages/expo-linear-gradient/src/harmonyGradient';
import {
  createHarmonyRegistry,
  type HarmonyBridge,
} from '../../packages/expo-modules-core/src/HarmonyRegistry';
import { ExpoModuleConfig } from '../../packages/expo-modules-autolinking/src/ExpoModuleConfig';
import {
  resolveModuleAsync,
  generateHarmonyProviderAsync,
} from '../../packages/expo-modules-autolinking/src/platforms/harmony';

const descriptor = {
  name: 'Example',
  constants: { version: '57' },
  methods: ['echo', 'fail'],
  syncMethods: ['read'],
};

function setup(descriptors = [descriptor]) {
  const events: string[] = [];
  const native = new Map<string, (value: unknown) => void>();
  const bridge: HarmonyBridge = {
    uuid: () => 'test',
    releaseObject: () => {},
    viewConfigs: () => '{}',
    directories: () => '["cache","files"]',
    describe: () => JSON.stringify(descriptors),
    invokeSync: (name, method, args) => JSON.stringify({ value: [name, method, JSON.parse(args)] }),
    invoke: async (_, method, args) =>
      method === 'echo'
        ? JSON.stringify({ value: JSON.parse(args) })
        : JSON.stringify({ code: 'ERR_SAMPLE', error: 'reason' }),
    observe: (name, event, active) => events.push([name, event, active].join(':')),
  };
  const modules = createHarmonyRegistry(bridge, (key, handler) => {
    native.set(key, handler);
    return { remove: () => native.delete(key) };
  });
  return { module: modules.Example!, native, events };
}

test('constants, synchronous calls and detached asynchronous methods', async () => {
  const { module } = setup();
  assert.equal(module.version, '57');
  assert.deepEqual(module.read(0), ['Example', 'read', [0]]);
  const { echo } = module;
  assert.deepEqual(await echo(null, false, '中文', { n: 3 }), [null, false, '中文', { n: 3 }]);
  await assert.rejects(module.fail(), { code: 'ERR_SAMPLE', message: 'reason' });
});

test('one native listener per event, removed at the last unsubscribe', () => {
  const { module, native, events } = setup();
  const received: unknown[] = [];
  const a = module.addListener('tick', (x) => received.push(x));
  const b = module.addListener('tick', (x) => received.push(x));
  native.get('expo:Example:tick')!(23);
  a.remove();
  a.remove();
  native.get('expo:Example:tick')!(42);
  b.remove();
  assert.deepEqual(received, [23, 23, 42]);
  assert.deepEqual(events, ['Example:tick:true', 'Example:tick:false']);
  assert.equal(native.size, 0);
});

test('rejects duplicate native names and exports', () => {
  assert.throws(() => setup([descriptor, descriptor]), /Duplicate Expo module/);
  assert.throws(() => setup([{ ...descriptor, methods: ['version'] }]), /Duplicate Expo export/);
});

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

test('native reference ownership ends exactly once on explicit release', () => {
  const ids: number[] = [];
  const objects = createHarmonyObjects((id) => ids.push(id));
  const Ref = objects.SharedRef as unknown as new (id: number) => {
    release(): void;
    __expo_shared_object_id__?: number;
  };
  const ref = new Ref(12);
  assert.equal(ref.__expo_shared_object_id__, 12);
  ref.release();
  ref.release();
  assert.equal(ref.__expo_shared_object_id__, undefined);
  assert.deepEqual(ids, [12]);
});
test('blob respects view offsets and isolates caller buffers and slices', async () => {
  const input = Uint8Array.of(78, 65, 66, 79);
  const file = new Blob([input.subarray(1, 3), '文'], { type: 'TEXT/PLAIN' });
  input.fill(0);
  assert.equal(file.type, 'text/plain');
  assert.equal(file.size, 5);
  const returned = await file.bytes();
  returned.fill(0);
  assert.equal(await file.text(), 'AB文');
  assert.equal(await file.slice(-3).text(), '文');
  assert.equal(file.slice(4, 2).size, 0);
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
