// Black-box contract for the distributed CLI and Node entry point. This suite never uses a real SDK.
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const JSON5 = require('json5');

const { Harmony, URIScheme } = require('..');
const cli = path.resolve(__dirname, '../cli.js');
const moduleFile = 'entry/src/main/module.json5';
const record = '.expo-rnoh-schemes.json';
const skill = (...uris) => ({
  actions: ['ohos.want.action.viewData'],
  entities: ['entity.system.browsable'],
  uris,
});
const home = { actions: ['action.system.home'], entities: ['entity.system.home'] };
const appLink = {
  ...skill({ scheme: 'https', host: 'verified.example', pathStartWith: 'account' }),
  domainVerify: true,
};
const manifest = (...skills) => ({
  module: {
    name: 'entry',
    mainElement: 'EntryAbility',
    querySchemes: ['sms', 'mailto'],
    abilities: [
      { name: 'EntryAbility', skills: [home, appLink, ...skills] },
      { name: 'LoginAbility', skills: [skill({ scheme: 'private', host: 'auth.example' })] },
    ],
  },
});
const read = (file) => fs.readFileSync(file, 'utf8');
const json = (file) => JSON.parse(read(file));
const parse = (file) => JSON5.parse(read(file));
function write(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, typeof value === 'string' ? value : JSON.stringify(value, null, 2) + '\n');
  return file;
}

function project(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'expo uri scheme '));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const bin = path.join(root, 'bin');
  fs.mkdirSync(bin);
  const log = path.join(root, 'hdc-calls.jsonl');
  // Isolation is intentional: even if the fake hdc is missing there is no fallback
  // to the user's PATH or a connected phone. Only absolute Node executables run.
  const env = {
    PATH: bin,
    HOME: root,
    CI: '1',
    EXPO_OFFLINE: '1',
    NO_UPDATE_NOTIFIER: '1',
    NO_COLOR: '1',
    CALL_LOG: log,
    ...(process.platform === 'win32' ? { SystemRoot: process.env.SystemRoot } : {}),
  };
  function launch(args, ok = true, cwd = root) {
    const child = spawnSync(process.execPath, args, { cwd, encoding: 'utf8', env, timeout: 10000 });
    if (child.error) throw child.error;
    const text = child.stdout + '\n' + child.stderr;
    assert.equal(child.status, ok ? 0 : 1, text);
    return text;
  }
  return {
    root,
    env,
    bin,
    log,
    file: (name, value) => write(path.join(root, name), value),
    run: (...args) => launch([cli, ...args]),
    fail: (...args) => launch([cli, ...args], false),
    from: (folder, ...args) => launch([cli, ...args], true, path.join(root, folder)),
    api: (opts) =>
      launch([
        '-e',
        `
      const api=require(${JSON.stringify(path.resolve(__dirname, '..'))});
      api.Harmony.openAsync(JSON.parse(process.argv[1])).then(console.log, error=>{
        console.error(error.message);
        process.exitCode=1;
      });
    `,
        JSON.stringify(opts),
      ]),
    calls: () =>
      fs.existsSync(log)
        ? read(log)
            .trim()
            .split('\n')
            .map((line) => JSON.parse(line))
        : [],
  };
}

function managed(t, { cache = false, mixed = false } = {}) {
  const p = project(t);
  const folder = cache ? '.expo/harmony-host' : 'harmony';
  const native = p.file(folder + '/' + moduleFile, manifest(skill({ scheme: 'before' })));
  p.file(folder + '/.expo-rnoh-generated', cache ? 'expo-rnoh\n' : 'create-expo\n');
  const config = p.file('app.json', {
    expo: {
      name: '测试',
      platforms: mixed ? ['android', 'ios', 'harmony'] : ['harmony'],
      scheme: 'before',
      harmony: { bundleName: 'org.example.demo' },
      ios: { scheme: 'ios-only' },
      android: { package: 'org.example.android' },
    },
  });
  return { ...p, config, native, folder, ownership: path.join(p.root, folder, record) };
}

test('discovers a native JSON5 project, preserves comments and unrelated skills, normalizes names', async (t) => {
  const p = project(t);
  const file = p.file(
    'harmony/' + moduleFile,
    '// hand-written project\n' +
      JSON.stringify(manifest(), null, 2).replace('"name": "entry"', "name: 'entry'")
  );
  const opts = { projectRoot: p.root };
  assert.deepEqual(URIScheme.getAvailablePlatforms(opts), ['harmony']);
  assert.equal(Harmony.getConfigPath(p.root), file);
  assert.match(p.run('add', 'Example+App.57'), /Added URI protocol "example\+app.57"/);
  assert.deepEqual(await Harmony.getAsync(opts), ['example+app.57']);
  assert.match(read(file), /hand-written project/);
  assert.deepEqual(parse(file), manifest(skill({ scheme: 'example+app.57' })));
  assert.match(p.run('list'), /example\+app\.57:\/\//);
  const before = read(file);
  assert.match(p.run('add', 'example+app.57', '--harmony'), /already registered/);
  assert.equal(read(file), before);
  assert.match(p.run('remove', 'EXAMPLE+APP.57'), /Removed URI protocol/);
  assert.deepEqual(parse(file), manifest());
  assert.match(p.run('remove', 'example+app.57'), /not registered/);
  assert.equal(fs.existsSync(path.join(p.root, 'app.json')), false);
});

test('Node API auto-discovers entry, module, and single-manifest roots and returns edit status', async (t) => {
  for (const file of [moduleFile, 'src/main/module.json5', 'module.json5']) {
    const p = project(t);
    p.file(file, manifest());
    const opts = { projectRoot: p.root, uri: 'demo', harmony: true };
    assert.equal(Harmony.isAvailable(p.root), true);
    assert.equal(await Harmony.addAsync({ ...opts, dryRun: true }), false);
    assert.deepEqual(await URIScheme.addAsync({ ...opts }), ['harmony']);
    assert.equal(await Harmony.addAsync(opts), false);
    assert.deepEqual(await Harmony.getAsync(opts), ['demo']);
    assert.deepEqual(await URIScheme.removeAsync({ ...opts }), ['harmony']);
    assert.equal(await Harmony.removeAsync(opts), false);
  }
});

for (const cache of [false, true]) {
  test(
    'managed ' +
      (cache ? 'cache host' : 'harmony project') +
      ' keeps native, config and generated rule ownership in sync',
    async (t) => {
      const p = managed(t, { cache });
      const before = [read(p.config), read(p.native)];
      assert.match(p.run('add', 'new', '--dry-run'), /Would add new/);
      assert.deepEqual([read(p.config), read(p.native)], before);
      assert.equal(fs.existsSync(p.ownership), false);
      p.run('add', 'New');
      assert.deepEqual(json(p.config).expo.scheme, ['before', 'new']);
      assert.deepEqual(json(p.ownership), {
        version: 1,
        ability: 'EntryAbility',
        schemes: ['new'],
      });
      assert.deepEqual(await Harmony.getAsync({ projectRoot: p.root }), ['before', 'new']);
      const snapshot = [p.config, p.native, p.ownership].map(read);
      assert.match(p.from(p.folder, 'remove', 'new', '--dry-run'), /Would remove new/);
      assert.deepEqual([p.config, p.native, p.ownership].map(read), snapshot);
      p.from(p.folder, 'remove', 'new');
      assert.equal(json(p.config).expo.scheme, 'before');
      assert.deepEqual(json(p.ownership).schemes, []);
      assert.deepEqual(parse(p.native), manifest(skill({ scheme: 'before' })));
    }
  );
}

test('mixed projects edit only the Harmony override and can opt out of a shared protocol', async (t) => {
  const p = managed(t, { mixed: true });
  const before = json(p.config).expo;
  p.file('ios/keep.txt', 'original');
  p.file('android/keep.txt', 'original');
  p.run('remove', 'before', '--harmony');
  assert.deepEqual(json(p.config).expo, { ...before, harmony: { ...before.harmony, scheme: [] } });
  p.run('add', 'new', '--harmony');
  assert.deepEqual(json(p.config).expo, {
    ...before,
    harmony: { ...before.harmony, scheme: 'new' },
  });
  assert.deepEqual(await Harmony.getAsync({ projectRoot: p.root }), ['new']);
  for (const platform of ['ios', 'android'])
    assert.equal(read(path.join(p.root, platform, 'keep.txt')), 'original');
});

test('static Expo projects are editable before prebuild with either config shape', async (t) => {
  for (const wrapped of [true, false]) {
    const p = project(t);
    const exp = { platforms: ['harmony'], harmony: { bundleName: 'org.example.static' } };
    const file = p.file(wrapped ? 'app.json' : 'app.config.json', wrapped ? { expo: exp } : exp);
    assert.equal(Harmony.isAvailable(p.root), true);
    assert.equal(await Harmony.getProjectIdAsync({ projectRoot: p.root }), 'org.example.static');
    p.run('add', 'demo');
    assert.match(p.run('list'), /demo:\/\//);
    const after = json(file);
    assert.equal((after.expo ?? after).scheme, 'demo');
    p.run('remove', 'demo');
    assert.deepEqual(await Harmony.getAsync({ projectRoot: p.root }), []);
    assert(!fs.existsSync(path.join(p.root, 'harmony')));
  }
});

test('custom --module-path and --ability bypass the default manifest and app configuration', async (t) => {
  const p = managed(t);
  const file = p.file('native module/demo.json5', manifest());
  const flags = ['--module-path', path.relative(p.root, file), '--ability', 'LoginAbility'];
  const snapshot = [p.native, p.config].map(read);
  p.run('add', 'custom', ...flags);
  assert.match(p.run('list', ...flags), /custom:\/\//);
  assert.deepEqual(
    await Harmony.getAsync({ projectRoot: p.root, modulePath: file, ability: 'LoginAbility' }),
    ['private', 'custom']
  );
  assert.deepEqual(parse(file).module.abilities[0], manifest().module.abilities[0]);
  p.run('remove', 'custom', ...flags);
  assert.deepEqual(parse(file), manifest());
  assert.deepEqual([p.native, p.config].map(read), snapshot);
  assert.match(p.fail('add', 'custom', '--ability', 'Missing', '--harmony'), /Missing/);
  assert.match(p.fail('list', '--module-path', 'not-there.json5'), /does not exist/);
});

test('Node API resolves a relative modulePath from projectRoot, not the calling process', async (t) => {
  const p = project(t);
  const modulePath = 'native project/feature/main.json5';
  const file = p.file(modulePath, manifest());
  const options = { projectRoot: p.root, modulePath, uri: 'example' };
  assert.deepEqual(URIScheme.getAvailablePlatforms(options), ['harmony']);
  assert.equal(await Harmony.addAsync(options), true);
  assert.deepEqual(await Harmony.getAsync(options), ['example']);
  assert.deepEqual(parse(file), manifest(skill({ scheme: 'example' })));
  assert.equal(await Harmony.removeAsync(options), true);
  assert.deepEqual(parse(file), manifest());
});

test('selecting another managed ability leaves the Expo config and entry ownership unchanged', (t) => {
  const p = managed(t);
  p.run('add', 'owned', '--harmony');
  const keep = [p.config, p.ownership].map(read);
  const before = parse(p.native);
  p.run('add', 'login', '--harmony', '--ability', 'LoginAbility');
  const updated = parse(p.native);
  assert.deepEqual(updated.module.abilities[0], before.module.abilities[0]);
  assert.deepEqual(updated.module.abilities[1].skills.at(-1), skill({ scheme: 'login' }));
  p.run('remove', 'login', '--harmony', '--ability', 'LoginAbility');
  assert.deepEqual([p.config, p.ownership].map(read), keep);
  assert.deepEqual(parse(p.native), before);
});

test('malformed and linked native configuration is not replaced by partial edits', (t) => {
  const p = managed(t);
  const original = read(p.config);
  write(p.native, '{ broken ');
  assert.match(p.fail('add', 'demo', '--harmony'), /Cannot parse/);
  assert.equal(read(p.native), '{ broken ');
  fs.unlinkSync(p.native);
  const other = p.file('another.json5', manifest());
  fs.linkSync(other, p.native);
  assert.match(p.fail('add', 'demo', '--harmony'), /regular configuration file/);
  assert.deepEqual(parse(other), manifest());
  assert.equal(read(p.config), original);
  assert(!fs.existsSync(p.ownership));
});

test('does not widen or partly remove constrained or verified links', (t) => {
  const p = managed(t);
  write(
    p.native,
    manifest(
      skill({ scheme: 'locked', host: 'org.example', path: 'login' }),
      skill({ scheme: 'locked' })
    )
  );
  const snapshot = [p.native, p.config].map(read);
  for (const verb of ['add', 'remove']) {
    assert.match(p.fail(verb, 'locked', '--harmony'), /extra constraints/);
    assert.match(p.fail(verb, 'HTTPS', '--harmony'), /App Link/);
  }
  assert.match(p.fail('add', 'private', '--harmony'), /Another ability/);
  assert.deepEqual([p.native, p.config].map(read), snapshot);
  assert(!fs.existsSync(p.ownership));
});

test('invalid input, dynamic configuration and corrupt ownership state never partly update a project', (t) => {
  const p = managed(t);
  const snapshot = [p.native, p.config].map(read);
  for (const name of ['9abc', 'a b', 'bad_scheme', 'app://host/path']) {
    assert.match(p.fail('add', name, '--harmony'), /Expected a URI scheme/);
  }
  assert.match(p.fail('add', '--harmony'), /No URI protocol/);
  write(p.ownership, { version: 2, ability: 'EntryAbility', schemes: [] });
  assert.match(p.fail('add', 'valid', '--harmony'), /ownership/);
  p.file('app.config.ts', "throw new Error('must not execute')");
  assert.match(p.fail('remove', 'before', '--harmony'), /app.config.ts/);
  assert.deepEqual([p.native, p.config].map(read), snapshot);
  assert.equal(json(p.ownership).version, 2);
});

function deviceProject(t) {
  const p = project(t);
  fs.symlinkSync(process.execPath, path.join(p.bin, 'node'));
  const hdc = write(
    path.join(p.bin, 'hdc'),
    `#!/usr/bin/env node
const fs = require('node:fs');
const args=process.argv.slice(2);
fs.appendFileSync(process.env.CALL_LOG,JSON.stringify(args)+'\\n');
if(args.join(' ')==='list targets'){
  process.stdout.write(process.env.DEVICES ?? 'test-001\\r\\n');
} else {
  process.stdout.write(process.env.AA_RESULT ?? 'start ability successfully.\\r\\n');
  process.stderr.write(process.env.AA_ERROR ?? '');
  process.exitCode=Number(process.env.AA_EXIT ?? 0);
}
`
  );
  fs.chmodSync(hdc, 0o755);
  return p;
}

const fakeDeviceTest = process.platform === 'win32' ? test.skip : test;
const listing = ['list', 'targets'];
const launchArgs = (quotedUri, device = 'test-001', extra = []) => [
  '-t',
  device,
  'shell',
  'aa',
  'start',
  ...extra,
  '-A',
  'ohos.want.action.viewData',
  '-e',
  'entity.system.browsable',
  '-U',
  quotedUri,
];

fakeDeviceTest(
  'implicit query launch selects one device and preserves encoded query pairs, fragments and triple slashes',
  (t) => {
    const p = deviceProject(t);
    const uri =
      'demo:///a b/c%20d?email=a%40example.test&x=%2Fone%3Fnext%3Dtwo&x=hello world&bare#章节 1';
    const expected =
      'demo:///a%20b/c%20d?email=a%40example.test&x=%2Fone%3Fnext%3Dtwo&x=hello%20world&bare=#%E7%AB%A0%E8%8A%82%201';
    assert.equal(Harmony.escapeUri(uri), expected);
    assert.equal(Harmony.escapeUri(expected), expected);
    const output = p.run('open', uri, '--harmony');
    assert.match(output, /Opened demo URI/);
    assert.doesNotMatch(output, /a%40example|hello world/);
    assert.deepEqual(p.calls(), [listing, launchArgs("'" + expected + "'")]);
  }
);

fakeDeviceTest('empty target list, ambiguous devices and disconnected target never launch', (t) => {
  const p = deviceProject(t);
  const open = ['open', 'demo://screen', '--harmony'];
  p.env.DEVICES = '[Empty]\r\n';
  assert.match(p.fail(...open), /No HarmonyOS device/);
  p.env.DEVICES = 'device-a\r\n192.0.2.4:8710\r\n';
  assert.match(p.fail(...open), /More than one/);
  assert.match(p.fail(...open, '--device', 'absent'), /not connected/);
  assert.deepEqual(p.calls(), [listing, listing, listing]);
  p.run(
    ...open,
    '--device',
    '192.0.2.4:8710',
    '--bundle-name',
    'org.sample.app',
    '--ability',
    'LoginAbility'
  );
  assert.deepEqual(p.calls().slice(-2), [
    listing,
    launchArgs("'demo://screen'", '192.0.2.4:8710', ['-b', 'org.sample.app', '-a', 'LoginAbility']),
  ]);
});

fakeDeviceTest('explicit launch resolves bundle from AppScope, static config or --package', (t) => {
  const p = deviceProject(t);
  p.file('harmony/' + moduleFile, manifest());
  p.file('harmony/AppScope/app.json5', "{app:{bundleName:'org.example.native',},}");
  const base = ['open', 'demo://screen', '--harmony'];
  p.run(...base, '--ability', 'LoginAbility');
  p.run(...base, '--package', 'org.example.override');
  assert.deepEqual(p.calls(), [
    listing,
    launchArgs("'demo://screen'", 'test-001', ['-b', 'org.example.native', '-a', 'LoginAbility']),
    listing,
    launchArgs("'demo://screen'", 'test-001', ['-b', 'org.example.override', '-a', 'EntryAbility']),
  ]);
  const staticProject = deviceProject(t);
  staticProject.file('app.json', { expo: { harmony: { bundleName: 'org.example.static' } } });
  staticProject.run(...base, '--ability', 'Other');
  assert.deepEqual(staticProject.calls(), [
    listing,
    launchArgs("'demo://screen'", 'test-001', ['-b', 'org.example.static', '-a', 'Other']),
  ]);
});

fakeDeviceTest(
  'raw URLs are passed as a single quoted remote argument, including apostrophes and metacharacters',
  (t) => {
    const p = deviceProject(t);
    const uri = "demo://screen?label=O'Brien & amount=$7; (ready) #用户";
    const quoted = "'demo://screen?label=O'\\''Brien & amount=$7; (ready) #用户'";
    p.run('open', uri, '--harmony', '--raw');
    assert.deepEqual(p.calls(), [listing, launchArgs(quoted)]);
    assert.match(
      p.api({ uri, escapeUri: false, bundleName: 'org.example.api' }),
      /start ability successfully/
    );
    assert.deepEqual(p.calls().slice(-2), [
      listing,
      launchArgs(quoted, 'test-001', ['-b', 'org.example.api', '-a', 'EntryAbility']),
    ]);
  }
);

fakeDeviceTest('rejects invalid launch parameters before querying any device', (t) => {
  const p = deviceProject(t);
  assert.match(p.fail('open', 'demo://screen'), /target platform/);
  for (const uri of ['missing-scheme', 'demo:', 'demo://path\nother', '1app://host']) {
    assert.match(p.fail('open', uri, '--harmony'), /valid URI/);
  }
  assert.match(
    p.fail('open', 'demo://screen', '--harmony', '--bundle-name', 'invalid name'),
    /Invalid HarmonyOS bundle/
  );
  assert.match(
    p.fail(
      'open',
      'demo://screen',
      '--harmony',
      '--bundle-name',
      'org.example.app',
      '--ability',
      'Invalid;Ability'
    ),
    /Invalid HarmonyOS ability/
  );
  assert.deepEqual(p.calls(), []);
});

fakeDeviceTest(
  'aa errors returned with exit zero and hdc failures are surfaced without echoing query data',
  (t) => {
    const p = deviceProject(t);
    const open = ['open', 'demo://login?code=sample-private-value', '--harmony'];
    p.env.AA_RESULT = '';
    p.env.AA_ERROR = 'Error: failed to start ability. code: 16000011\n';
    const error = p.fail(...open);
    assert.match(error, /code 16000011/);
    assert.doesNotMatch(error, /sample-private-value/);
    p.env.AA_ERROR = 'unexpected output';
    assert.match(p.fail(...open), /did not open/);
    p.env.AA_EXIT = '2';
    const failed = p.fail(...open);
    assert.match(failed, /hdc did not complete/);
    assert.doesNotMatch(failed, /sample-private-value/);
    assert.equal(p.calls().length, 6);
  }
);

fakeDeviceTest('missing hdc fails cleanly in an isolated PATH', (t) => {
  const p = project(t);
  assert.match(p.fail('open', 'demo://screen', '--harmony'), /Cannot find hdc/);
  assert.deepEqual(p.calls(), []);
});
