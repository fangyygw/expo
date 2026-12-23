const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

class CaseConditionError extends Error {}

// Exercise the same fixture callbacks as the demo without opening a photo library.
function fixtures(remove, os = 'ios', accessPrivileges = 'all') {
  const file = path.resolve(__dirname, '../../apps/expo-example/src/expo-media-library/mediaFixtures.ts');
  const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const sample = { id: 'sample', delete: remove };
  const inputs = {
    'expo-asset': { Asset: { fromModule: () => ({ downloadAsync: async () => ({ localUri: 'file:///test.png' }) }) } },
    'expo-media-library': {
      Asset: { create: async () => sample },
      Album: { create: async () => sample, delete: remove },
      getPermissionsAsync: async () => ({ granted: true, accessPrivileges }),
    },
    'react-native': { Platform: { OS: os } },
    '../registry': { CaseConditionError },
    '../validation/publicTypes': { assertResult: assert.ok },
    '../../assets/image/sample.png': 1,
  };
  const api = {};
  new Function('exports', 'require', outputText)(api, (name) => inputs[name]);
  return api;
}

test('limited iOS access stops before album operations and still allows one sample', async () => {
  let calls = 0;
  const api = fixtures(async () => calls++, 'ios', 'limited');
  await assert.rejects(api.withAlbum(async () => assert.fail('album check ran')), CaseConditionError);
  assert.equal(calls, 0);
  assert.equal(await api.withSample(async (asset) => asset.id), 'sample');
  assert.equal(calls, 1);
});

for (const method of ['withSample', 'withAlbum']) {
  test(method + ' never retries an explicit deletion after the user cancels', async () => {
    let calls = 0;
    const api = fixtures(async () => {
      calls++;
      throw new Error('PHPhotosErrorDomain错误3072');
    });
    await assert.rejects(
      api[method](async (asset, ...args) => args.at(-1)(() => asset.delete())),
      CaseConditionError
    );
    assert.equal(calls, 1);
  });

  test(method + ' never retries deletion after a post-delete assertion fails', async () => {
    let calls = 0;
    const api = fixtures(async () => calls++);
    await assert.rejects(
      api[method](async (asset, ...args) => {
        await args.at(-1)(() => asset.delete());
        throw new Error('readback failed');
      }),
      /readback failed/
    );
    assert.equal(calls, 1);
  });

  test(method + ' cleans up a read-only check exactly once and waits for confirmation', async () => {
    let calls = 0;
    const api = fixtures(async () => {
      await new Promise((resolve) => setImmediate(resolve));
      calls++;
    });
    assert.equal(await api[method](async () => 'read'), 'read');
    assert.equal(calls, 1);
  });
}

test('cancelling a HarmonyOS media operation does not open another prompt', async () => {
  let calls = 0;
  const api = fixtures(async () => calls++, 'harmony');
  await assert.rejects(api.withSample(async () => {
    throw Object.assign(new Error('cancel'), { code: 'ERR_MEDIA_LIBRARY_CANCELED' });
  }), CaseConditionError);
  assert.equal(calls, 0);
});
