import assert from 'node:assert/strict';
import { it } from 'node:test';

import { assertReleasePackages, isReleasePackage } from './releaseScope';
import { findBlockedPackages } from './tasks/checkPackageAccess';
import { getListOfPackagesAsync } from '../Packages';

it('limits the release graph to the SDK and its two public initializers', async () => {
  const all = await getListOfPackagesAsync();
  const eligible = all.filter(isReleasePackage);
  const names = eligible.map((pkg) => pkg.packageName);
  assert.deepEqual(names.filter((name) => !name.startsWith('@')).sort(), [
    'create-expo-module-oh',
    'create-expo-oh',
  ]);
  assert.equal(eligible.filter((pkg) => pkg.isTemplate()).length, 5);
  assert.ok(names.includes('@expo-rnoh/expo'));
  assertReleasePackages(eligible);
  for (const name of ['@expo/osascript', '@expo/plist', 'expo-modules-jsi', 'pod-install']) {
    const upstream = all.find((pkg) => pkg.packageName === name);
    assert.ok(upstream);
    assert.ok(!names.includes(name));
    assert.throws(() => assertReleasePackages([...eligible, upstream]), /outside/i);
  }
});

it('checks existing packages and first releases without relying on an upstream team', async () => {
  const writable = '@expo-rnoh/expo';
  const fresh = '@expo-rnoh/new';
  const taken = 'create-expo-oh';
  const unscoped = 'create-expo-module-oh';
  const candidates = [writable, fresh, taken, unscoped];
  const access = { [writable]: 'read-write' };
  const exists = async (name: string) => name === taken;
  assert.deepEqual(await findBlockedPackages(candidates, access, exists, async () => true), [
    taken,
  ]);
  assert.deepEqual(await findBlockedPackages(candidates, access, exists, async () => false), [
    fresh,
    taken,
  ]);
  await assert.rejects(
    findBlockedPackages(
      [fresh],
      {},
      async () => {
        throw new Error('registry unavailable');
      },
      async () => true
    ),
    /registry unavailable/
  );
});
