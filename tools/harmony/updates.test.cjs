// Run the real ArkTS update pipeline, replacing only the HarmonyOS/RNOH system APIs.
const assert = require('node:assert/strict');
const { test } = require('node:test');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const ts = require('typescript');
const { compileFunction } = require('node:vm');

const keys = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const url = 'https://updates.example.test/manifest';
const fixture = Buffer.from('fixture, never evaluated as JavaScript');
const digest = (bytes) => crypto.createHash('sha256').update(bytes).digest('base64url');
const makeManifest = (id, day) => ({
  id: '00000000-0000-0000-0000-00000000000' + id,
  runtimeVersion: '57',
  createdAt: '2026-12-' + day + 'T00:00:00Z',
  assets: [{ key: 'picture', url: url + '/picture', fileExtension: '.png', hash: digest(fixture) }],
  launchAsset: { key: 'launch', url: url + '/app.js', hash: digest(fixture) },
});

function setup(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'updates-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const host = {
    filesDir: root,
    resourceManager: {
      getRawFileContentSync(name) {
        if (name === 'app.config')
          return Buffer.from(
            JSON.stringify({
              runtimeVersion: '57',
              updates: { url, codeSigningCertificate: 'test.pem', checkAutomatically: 'NEVER' },
            })
          );
        if (name === 'expo-updates.pem')
          return keys.publicKey.export({ type: 'spki', format: 'pem' });
        throw new Error(name);
      },
      async getRawFileContent() {
        return Buffer.from('embedded');
      },
    },
  };
  const store = new Map();
  const preferences = {
    putSync(k, v) {
      store.set(k, v);
    },
    getSync(k, fallback) {
      return store.get(k) ?? fallback;
    },
    deleteSync(k) {
      store.delete(k);
    },
    getAllSync() {
      return {};
    },
    async flush() {},
  };
  const endpoint = {
    manifest: makeManifest(1, 10),
    body: fixture,
    badSignature: false,
    downloads: [],
  };
  const http = {
    HttpDataType: { ARRAY_BUFFER: 1 },
    RequestMethod: { GET: 1 },
    createHttp() {
      return {
        async request(link, opts) {
          if (link !== url) endpoint.downloads.push(link);
          assert.equal(opts.maxRedirects, 0);
          let data = endpoint.body,
            header = {};
          if (link === url) {
            assert.equal(opts.header['expo-runtime-version'], '57');
            const raw = Buffer.from(JSON.stringify(endpoint.manifest));
            const signature = crypto.sign('RSA-SHA256', raw, keys.privateKey).toString('base64');
            header['Expo-Signature'] =
              'sig="' + signature + '", keyid="root", alg="rsa-v1_5-sha256"';
            data = endpoint.badSignature ? Buffer.concat([raw, Buffer.from(' ')]) : raw;
            if (endpoint.multipart) {
              assert.match(opts.header.accept, /multipart\/mixed/);
              const name = endpoint.manifest.type ? 'directive' : 'manifest';
              const signature = endpoint.unsigned
                ? ''
                : 'Expo-Signature: ' + header['Expo-Signature'] + '\r\n';
              const part = Buffer.concat([
                Buffer.from(
                  '--test-part\r\nContent-Disposition: form-data; name="' +
                    name +
                    '"\r\n' +
                    signature +
                    '\r\n'
                ),
                data,
                Buffer.from('\r\n'),
              ]);
              data = Buffer.concat([
                Buffer.from(
                  '--test-part\r\nContent-Disposition: form-data; name=extensions\r\n\r\n{}\r\n'
                ),
                part,
                ...(endpoint.duplicate ? [part] : []),
                Buffer.from('--test-part--\r\n'),
              ]);
              header = { 'Content-Type': 'multipart/mixed; boundary="test-part"' };
            }
          } else assert.deepEqual(opts.header, {});
          return {
            header,
            responseCode: 200,
            result: data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
          };
        },
        destroy() {},
      };
    },
  };
  const fileIo = {
    OpenMode: { CREATE: 1, WRITE_ONLY: 2, TRUNC: 4, READ_ONLY: 0 },
    accessSync: fs.existsSync,
    openSync(name) {
      return { fd: fs.openSync(name, 'w') };
    },
    writeSync(fd, b) {
      return fs.writeSync(fd, new Uint8Array(b));
    },
    closeSync: (file) => fs.closeSync(file.fd),
    fsyncSync: fs.fsyncSync,
    readTextSync: (name) => fs.readFileSync(name, 'utf8'),
    mkdirSync: (name, r) => fs.mkdirSync(name, { recursive: !!r }),
    renameSync: fs.renameSync,
    async open(name) {
      return { fd: fs.openSync(name, 'r') };
    },
    async stat(fd) {
      return fs.fstatSync(fd);
    },
    async read(fd, b) {
      return fs.readSync(fd, new Uint8Array(b));
    },
    async close(file) {
      return fs.closeSync(file.fd);
    },
    listFileSync: fs.readdirSync,
    rmdirSync: (dir) => fs.rmSync(dir, { recursive: true, force: true }),
  };
  const imports = {
    '@kit.AbilityKit': {},
    '@kit.BasicServicesKit': { deviceInfo: { sdkApiVersion: 23 } },
    '@kit.ArkTS': {
      url: { URL: { parseURL: (s) => new URL(s) } },
      util: {
        generateRandomUUID: () => crypto.randomUUID(),
        Base64Helper: class {
          encodeToStringSync(input) {
            return Buffer.from(input).toString('base64');
          }
          decodeSync(input) {
            return Buffer.from(input, 'base64');
          }
        },
        TextEncoder: class {
          encodeInto(s) {
            return Buffer.from(s);
          }
        },
        TextDecoder: { create: () => ({ decodeToString: (b) => Buffer.from(b).toString('utf8') }) },
      },
    },
    '@kit.ArkData': { preferences: { getPreferencesSync: () => preferences } },
    '@kit.NetworkKit': { http },
    '@kit.CoreFileKit': { fileIo, fileUri: { getUriFromPath: (p) => 'file://' + p } },
    '@kit.DeviceCertificateKit': {
      cert: {
        EncodingFormat: { FORMAT_PEM: 1 },
        async createX509Cert({ data }) {
          return { getPublicKey: () => data, checkValidityWithDate() {} };
        },
      },
    },
    '@kit.CryptoArchitectureKit': {
      cryptoFramework: {
        createVerify(alg) {
          assert.equal(alg, 'RSA2048|PKCS1|SHA256');
          return {
            async init(pub) {
              this.pub = pub;
            },
            async verify(data, signature) {
              return crypto.verify('RSA-SHA256', data.data, this.pub, signature.data);
            },
          };
        },
        createMd(hash) {
          const md = crypto.createHash(hash);
          return {
            async update({ data }) {
              md.update(data);
            },
            async digest() {
              return { data: md.digest() };
            },
          };
        },
      },
    },
    '@rnoh/react-native-openharmony': {
      JSBundleProvider: class {},
      ResourceJSBundleProvider: class {},
    },
    '@expo-rnoh/expo-modules-core': {
      ExpoError: class extends Error {
        constructor(code, message) {
          super(message);
          this.code = code;
        }
      },
    },
  };
  const load = (name, pkg = 'expo-updates') => {
    const file = path.join(
      __dirname,
      '../../packages',
      pkg,
      'harmony/library/src/main/ets',
      name + '.ets'
    );
    const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    const result = {};
    compileFunction(code, ['require', 'exports'], { filename: file })((key) => {
      if (!(key in imports)) throw new Error('Missing import ' + key);
      return imports[key];
    }, result);
    imports['./' + name] = result;
    if (pkg !== 'expo-updates')
      imports['@expo-rnoh/' + pkg] = Object.assign({}, imports['@expo-rnoh/' + pkg], result);
    return result;
  };
  load('JsonDictionary', 'expo-json-utils');
  const { ExpoHeaders } = load('ExpoHeaders', 'expo-structured-headers');
  const { UpdateManifest } = load('UpdateManifest', 'expo-manifests');
  const { Manifest, ExpoUpdatesManifest, EmbeddedManifest, ManifestFactory } = load(
    'Manifest',
    'expo-manifests'
  );
  const { JsonDictionary } = load('JsonDictionary', 'expo-json-utils');
  const { UpdateState } = load('UpdateContracts', 'expo-updates-interface');
  load('Multipart');
  load('UpdateSignature');
  load('UpdateStore');
  const { UpdateRequests } = load('UpdateRequests');
  const { selectUpdateBundle, getUpdateStore } = load('UpdateLaunch');
  async function boot() {
    const ctx = { ...host };
    const provider = selectUpdateBundle(ctx);
    const bytes = await provider.getBundle();
    const storage = getUpdateStore(ctx);
    return {
      storage,
      bytes: Buffer.from(bytes),
      client: new UpdateRequests(storage, preferences, new UpdateState(), () => {}),
    };
  }
  return {
    boot,
    endpoint,
    JsonDictionary,
    UpdateManifest,
    Manifest,
    ExpoUpdatesManifest,
    EmbeddedManifest,
    ManifestFactory,
    ExpoHeaders,
  };
}

test('JsonDictionary supports typed getters, optionalString empty fallback, and rejects wrong types', (t) => {
  const { JsonDictionary } = setup(t);
  const dict = JsonDictionary.parse(
    JSON.stringify({
      title: 'expo',
      empty: '',
      missingNull: null,
      count: 42,
      badNum: '42',
      enabled: true,
      nested: { ok: true },
      items: [1, 2],
    })
  );
  assert.equal(dict.has('title'), true);
  assert.equal(dict.has('toString'), false);
  assert.equal(dict.optionalString('empty', 'fallback'), 'fallback');
  assert.equal(dict.optionalString('missingNull', 'fallback'), 'fallback');
  assert.equal(dict.optionalString('absent', 'fallback'), 'fallback');
  assert.throws(() => dict.optionalString('count', 'fallback'));
  assert.equal(dict.number('count'), 42);
  assert.equal(dict.optionalNumber('missingNull', 7), 7);
  assert.equal(dict.optionalNumber('absent', null), null);
  assert.throws(() => dict.number('badNum'));
  assert.equal(dict.boolean('enabled'), true);
  assert.equal(dict.optionalBoolean('missingNull', false), false);
  assert.throws(() => dict.boolean('title'));
  assert.equal(dict.optionalDictionary('nested')?.boolean('ok'), true);
  assert.equal(dict.optionalDictionary('missingNull'), null);
  assert.equal(dict.optionalArray('items')?.length, 2);
  assert.equal(dict.optionalArray('missingNull'), null);
  assert.throws(() => dict.optionalArray('title'));
});

test('manifest validation rejects unsafe paths, wrong runtimes and malformed identifiers', (t) => {
  const { UpdateManifest } = setup(t);
  const m = makeManifest(1, 10);
  assert.throws(() => new UpdateManifest(JSON.stringify(m), '58'));
  assert.throws(() => new UpdateManifest(JSON.stringify({ ...m, id: '../other' }), '57'));
  m.assets[0].fileExtension = '/file';
  assert.throws(() => new UpdateManifest(JSON.stringify(m), '57'));
});

test('UpdateManifest accepts omitted assets, null assets, and empty fileExtension while rejecting non-array assets', (t) => {
  const { UpdateManifest } = setup(t);
  const withoutAssets = makeManifest(1, 10);
  delete withoutAssets.assets;
  assert.equal(new UpdateManifest(JSON.stringify(withoutAssets), '57').assets.length, 0);

  const nullAssets = makeManifest(1, 10);
  nullAssets.assets = null;
  assert.equal(new UpdateManifest(JSON.stringify(nullAssets), '57').assets.length, 0);

  const emptyExt = makeManifest(1, 10);
  emptyExt.assets[0].fileExtension = '';
  const parsed = new UpdateManifest(JSON.stringify(emptyExt), '57');
  assert.equal(parsed.assets.length, 1);
  assert.equal(parsed.assets[0].extension, '');

  const badAssets = makeManifest(1, 10);
  badAssets.assets = 'bad';
  assert.throws(() => new UpdateManifest(JSON.stringify(badAssets), '57'));
});

test('ManifestFactory parses ExpoUpdatesManifest, EmbeddedManifest, plugins and rejects legacy releaseId', (t) => {
  const { Manifest, ExpoUpdatesManifest, EmbeddedManifest, ManifestFactory } = setup(t);
  const updatesRaw = JSON.stringify({
    id: 'ecd6111d-24b7-41a2-b503-9d96361af011',
    createdAt: '2026-01-01T00:00:00Z',
    runtimeVersion: '57',
    isVerified: true,
    metadata: { env: 'prod' },
    launchAsset: { url: 'https://example.org/bundle.js' },
    assets: [{ url: 'https://example.org/a.png' }],
    extra: {
      scopeKey: '@expo/example',
      eas: { projectId: 'proj-57' },
      expoClient: {
        name: 'Demo',
        version: '1.0.0',
        userInterfaceStyle: 'light',
        harmony: { backgroundColor: '#112233' },
        extra: { supportsRTL: true, forcesRTL: false },
        plugins: ['expo-router', ['expo-localization', { supportsRTL: true }]],
      },
      expoGo: {
        username: 'tester',
        developer: { tool: 'expo-cli' },
        packagerOpts: { dev: true },
        developmentClient: { silentLaunch: true },
      },
    },
  });
  const updates = ManifestFactory.parse(updatesRaw);
  assert.ok(updates instanceof Manifest && updates instanceof ExpoUpdatesManifest);
  assert.equal(updates.getID(), 'ecd6111d-24b7-41a2-b503-9d96361af011');
  assert.equal(updates.getRuntimeVersion(), '57');
  assert.equal(updates.getScopeKey(), '@expo/example');
  assert.equal(updates.getEASProjectID(), 'proj-57');
  assert.equal(updates.getBundleURL(), 'https://example.org/bundle.js');
  assert.equal(updates.getMetadata().string('env'), 'prod');
  assert.equal(updates.getName(), 'Demo');
  assert.equal(updates.getVersion(), '1.0.0');
  assert.equal(updates.getUserInterfaceStyle(), 'light');
  assert.equal(updates.getBackgroundColor(), '#112233');
  assert.equal(updates.supportsRTL(), true);
  assert.equal(updates.forcesRTL(), false);
  assert.equal(updates.isVerified(), true);
  assert.equal(updates.isDevelopmentMode(), true);
  assert.equal(updates.isDevelopmentSilentLaunch(), true);
  assert.equal(updates.isUsingDeveloperTool(), true);
  assert.equal(updates.getExpoGoUsername(), 'tester');
  assert.equal(updates.getPluginProperties('expo-localization').boolean('supportsRTL'), true);
  assert.equal(updates.getPluginProperties('expo-router'), null);

  const badPlugins = ManifestFactory.parse(
    JSON.stringify({
      id: 'bad-plugins',
      metadata: {},
      extra: { expoClient: { plugins: [123] } },
    })
  );
  assert.throws(() => badPlugins.getPluginProperties('expo-localization'), TypeError);

  const embedded = ManifestFactory.parse(
    JSON.stringify({
      id: 'embedded-57',
      originalFullName: '@expo/orig',
      projectId: 'eas-1',
      sdkVersion: '57.0.0',
      commitTime: 1700000000000,
      bundleUrl: 'https://example.org/embedded.js',
      slug: 'expo-demo',
      appKey: 'main',
    })
  );
  assert.ok(embedded instanceof Manifest && embedded instanceof EmbeddedManifest);
  assert.equal(embedded.getID(), 'embedded-57');
  assert.equal(embedded.getCommitTimeLong(), 1700000000000);
  assert.equal(embedded.getStableLegacyID(), '@expo/orig');
  assert.equal(embedded.getScopeKey(), '@expo/orig');
  assert.equal(embedded.getEASProjectID(), 'eas-1');
  assert.equal(embedded.getBundleURL(), 'https://example.org/embedded.js');
  assert.equal(embedded.getExpoGoSDKVersion(), '57.0.0');
  assert.equal(embedded.getSlug(), 'expo-demo');
  assert.equal(embedded.getAppKey(), 'main');

  assert.throws(
    () => ManifestFactory.parse('{"releaseId":"legacy"}'),
    /Legacy manifests are no longer supported/
  );
});
test('structured header strings round-trip and reject duplicate or malformed members', (t) => {
  const { ExpoHeaders } = setup(t);
  const input = { a: 'one, "two"', keyid: 'abc\\def' };
  assert.deepEqual(ExpoHeaders.parse(ExpoHeaders.serialize(input)), input);
  for (const data of [
    'sig="unauthorized",sig="dup"',
    'bad="unterminated',
    'a="x\r\n"',
    'not a dict',
  ]) {
    assert.throws(() => ExpoHeaders.parse(data));
  }
});
test('a new manifest reuses verified assets and downloads only damaged files', async (t) => {
  const { boot, endpoint } = setup(t);
  const first = await boot();
  await first.client.perform(true);
  const second = await boot();
  second.storage.confirm();
  assert.equal(endpoint.downloads.length, 2);
  fs.writeFileSync(new URL(second.storage.localAssets.picture), 'broken');
  endpoint.downloads.length = 0;
  endpoint.manifest = makeManifest(2, 11);
  await second.client.perform(true);
  assert.deepEqual(endpoint.downloads, [url + '/picture']);
  assert.deepEqual((await boot()).bytes, fixture);
});

test('only a verified complete update is selected, first-commit failure rolls back', async (t) => {
  const { boot, endpoint } = setup(t);
  const first = await boot();
  assert.equal(first.bytes.toString(), 'embedded');
  assert.equal((await first.client.perform(false)).isAvailable, true);
  assert.equal(first.storage.cursor.pending, '');
  endpoint.badSignature = true;
  await assert.rejects(first.client.perform(true), { code: 'ERR_UPDATES_SIGNATURE' });
  endpoint.badSignature = false;
  endpoint.body = Buffer.from('damaged');
  await assert.rejects(first.client.perform(true), { code: 'ERR_UPDATES_HASH' });
  assert.equal(first.storage.cursor.pending, '');
  endpoint.body = fixture;
  assert.equal((await first.client.perform(true)).isNew, true);
  const second = await boot();
  assert.deepEqual(second.bytes, fixture);
  second.storage.confirm();
  assert.ok(second.storage.localAssets.picture.startsWith('file://'));
  endpoint.manifest = makeManifest(2, 11);
  await second.client.perform(true);
  const trial = await boot();
  assert.equal(trial.storage.current.id, endpoint.manifest.id);
  const restored = await boot();
  assert.equal(restored.storage.current.id, makeManifest(1, 10).id);
  assert.equal((await restored.client.perform(false)).reason, 'updatePreviouslyFailed');
  endpoint.manifest = {
    type: 'rollBackToEmbedded',
    parameters: { commitTime: '2026-12-12T00:00:00Z' },
  };
  assert.equal((await restored.client.perform(true)).isRollBackToEmbedded, true);
  const rollback = await boot();
  assert.equal(rollback.bytes.toString(), 'embedded');
  endpoint.manifest = makeManifest(1, 10);
  assert.equal((await rollback.client.perform(false)).reason, 'updateRejectedBySelectionPolicy');
});
test('cached assets are checked again before launch', async (t) => {
  const { boot } = setup(t);
  const first = await boot();
  await first.client.perform(true);
  const second = await boot();
  second.storage.confirm();
  fs.writeFileSync(new URL(second.storage.localAssets.picture), 'corrupt');
  const third = await boot();
  assert.equal(third.bytes.toString(), 'embedded');
  assert.ok(third.storage.recovery.length > 0);
});

test('multipart signed manifest and directive preserve byte identity, reject unsigned or duplicate parts', async (t) => {
  const { boot, endpoint } = setup(t);
  endpoint.multipart = true;
  endpoint.manifest.extra = { description: '鸿蒙图像' };
  const { client, storage } = await boot();
  assert.equal((await client.perform(false)).isAvailable, true);
  endpoint.unsigned = true;
  await assert.rejects(client.perform(true), { code: 'ERR_UPDATES_MULTIPART' });
  endpoint.unsigned = false;
  endpoint.duplicate = true;
  await assert.rejects(client.perform(true), { code: 'ERR_UPDATES_MULTIPART' });
  endpoint.duplicate = false;
  endpoint.badSignature = true;
  await assert.rejects(client.perform(true), { code: 'ERR_UPDATES_SIGNATURE' });
  assert.equal(storage.cursor.pending, '');
  endpoint.badSignature = false;
  endpoint.manifest = { type: 'noUpdateAvailable' };
  assert.equal((await client.perform(false)).isAvailable, false);
});
