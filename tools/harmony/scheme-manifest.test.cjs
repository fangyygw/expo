const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const {
  normalizeScheme,
  getSchemes,
  addScheme,
  removeScheme,
  expoSchemes,
} = require('../../packages/uri-scheme/src/harmonyManifest.cjs');
const {
  copyHostTemplates,
  prepareHostSkeleton,
} = require('../../packages/@expo/cli/src/run/harmony/host-template.cjs');

// The two fields are required together by HarmonyOS Deep Linking.
const link = (...uris) => ({
  actions: ['ohos.want.action.viewData'],
  entities: ['entity.system.browsable'],
  uris,
});
const home = { actions: ['action.system.home'], entities: ['entity.system.home'] };
function fixture(...skills) {
  return {
    module: {
      mainElement: 'MainAbility',
      querySchemes: ['mailto', 'sms'],
      abilities: [
        { name: 'OtherAbility', skills: [link({ scheme: 'other' })] },
        { name: 'MainAbility', skills: [home, ...skills] },
      ],
    },
  };
}
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
function temporary(t) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-scheme-'));
  t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
  return folder;
}

test('canonicalizes RFC-style scheme names without discarding any URI restrictions', () => {
  assert.equal(normalizeScheme(' Expo+DEMO.3-a '), 'expo+demo.3-a');
  for (const bad of [
    null,
    {},
    [],
    1,
    '',
    ' ',
    '9app',
    'a_b',
    'my app',
    'myapp:',
    'myapp://host',
    'a/path',
    'a?x',
    'a#b',
    '中文',
  ]) {
    assert.throws(() => normalizeScheme(bad), TypeError);
  }
});

test('Harmony overrides the global scheme list, including intentionally empty lists', () => {
  const exp = {
    scheme: ['Global', 'global', 'shared'],
    ios: { scheme: 'ios-only' },
    android: { scheme: 'android-only' },
  };
  assert.deepEqual(expoSchemes(exp), ['global', 'shared']);
  assert.deepEqual(expoSchemes({ ...exp, harmony: { scheme: 'Native' } }), ['native']);
  assert.deepEqual(expoSchemes({ ...exp, harmony: { scheme: ['A', 'a', 'B'] } }), ['a', 'b']);
  assert.deepEqual(expoSchemes({ ...exp, harmony: { scheme: [] } }), []);
  assert.deepEqual(expoSchemes({ ...exp, harmony: { scheme: null } }), ['global', 'shared']);
  assert.deepEqual(expoSchemes({ scheme: ['http', 'myapp', 'HTTPS'] }), ['myapp']);
  assert.deepEqual(expoSchemes({}), []);
  assert.throws(() => expoSchemes({ scheme: ['myapp://example.com'] }), TypeError);
});

test('updates only the selected ability, preserving launcher, querySchemes and App Links', () => {
  const manifest = fixture({
    ...link({ scheme: 'https', host: 'app.example', pathStartWith: 'item' }),
    domainVerify: true,
  });
  const before = JSON.stringify(manifest);
  assert.deepEqual(getSchemes(manifest), []);
  assert.deepEqual(getSchemes(manifest, 'OtherAbility'), ['other']);
  assert.equal(addScheme(manifest, 'HTTP'), false);
  assert.equal(removeScheme(manifest, 'https'), false);
  assert.equal(addScheme(manifest, 'Demo'), true);
  assert.deepEqual(manifest.module.abilities[1].skills.at(-1), link({ scheme: 'demo' }));
  assert.equal(addScheme(manifest, 'demo'), false);
  assert.deepEqual(getSchemes(manifest), ['demo']);
  assert.equal(removeScheme(manifest, 'Demo'), true);
  assert.equal(removeScheme(manifest, 'Demo'), false);
  assert.equal(JSON.stringify(manifest), before);
  assert.equal(addScheme(manifest, 'second', 'OtherAbility'), true);
  assert.deepEqual(getSchemes(manifest, 'OtherAbility'), ['other', 'second']);
  assert.deepEqual(getSchemes(manifest), []);
  assert.throws(() => addScheme(manifest, 'demo', 'Unknown'), /Unknown/);
});

test('neither adds nor removes same-name constrained URI rules, including mixed registrations', () => {
  for (const restriction of [
    { host: 'domain.test' },
    { path: 'home' },
    { port: '8080' },
    { pathStartWith: 'login' },
    { pathRegex: '.*' },
    { type: 'image/jpeg' },
  ]) {
    const restricted = link({ scheme: 'Scoped', ...restriction });
    const manifest = fixture(restricted, link({ scheme: 'scoped' }));
    const before = JSON.stringify(manifest);
    assert.deepEqual(getSchemes(manifest), ['scoped']);
    assert.equal(addScheme(manifest, 'SCOPED'), false);
    assert.equal(removeScheme(manifest, 'scoped'), false);
    assert.equal(JSON.stringify(manifest), before);
    const limited = fixture(restricted);
    assert.equal(addScheme(limited, 'scoped'), false);
    assert.equal(removeScheme(limited, 'scoped'), false);
  }
});

test('does not remove unrelated URIs or multi-action rules', () => {
  const manifest = fixture(
    link(
      { scheme: 'remove' },
      { scheme: 'safe', host: 'demo' },
      { scheme: 'https', host: 'domain.test' }
    ),
    { ...link({ scheme: 'special' }), actions: ['ohos.want.action.viewData', 'another.action'] }
  );
  assert.equal(removeScheme(manifest, 'special'), false);
  assert.equal(removeScheme(manifest, 'remove'), true);
  assert.deepEqual(
    manifest.module.abilities[1].skills[1],
    link({ scheme: 'safe', host: 'demo' }, { scheme: 'https', host: 'domain.test' })
  );
});

test('both offline and packaged host generators register inbound schemes in module.json5', (t) => {
  const root = temporary(t);
  const installed = path.join(root, 'cli');
  const bundle = copyHostTemplates(installed);
  assert.ok(bundle.files.includes('harmonyManifest.cjs'));
  const shipped = require(path.join(installed, 'host-template.cjs'));
  const exp = {
    name: 'Demo',
    scheme: 'Global',
    harmony: { bundleName: 'org.sample.demo', scheme: ['demo', 'other', 'DEMO'] },
  };
  for (const [index, prepare] of [prepareHostSkeleton, shipped.prepareHostSkeleton].entries()) {
    const host = path.join(root, 'project-' + index, 'harmony');
    const file = path.join(host, 'entry/src/main/module.json5');
    prepare(host, exp, { tasks: Boolean(index) });
    assert.deepEqual(getSchemes(read(file)), ['demo', 'other']);
    assert.deepEqual(read(file).module.querySchemes, ['mailto', 'sms']);
    assert.deepEqual(read(file).module.abilities[0].skills[0], home);
    assert.deepEqual(prepare(host, exp, { tasks: Boolean(index) }).changed, []);
    prepare(host, { ...exp, harmony: { ...exp.harmony, scheme: [] } });
    assert.deepEqual(getSchemes(read(file)), []);
    assert.throws(
      () => prepare(host, { ...exp, harmony: { ...exp.harmony, scheme: 'bad://host' } }),
      TypeError
    );
    assert.deepEqual(getSchemes(read(file)), []);
  }
});

test('schemeStatus distinguishes absent, protected, web and plain registrations', () => {
  const {
    schemeStatus,
    expoSchemes: fromHost,
  } = require('../../packages/@expo/cli/src/run/harmony/host-template.cjs');
  assert.equal(fromHost, expoSchemes);
  const manifest = fixture(
    link({ scheme: 'open' }),
    link({ scheme: 'filter', host: 'only.test' }),
    { actions: ['something.else'], uris: [{ scheme: 'custom' }] }
  );
  assert.equal(schemeStatus(manifest, 'OPEN'), 'registered');
  assert.equal(schemeStatus(manifest, 'custom'), 'restricted');
  assert.equal(schemeStatus(manifest, 'filter'), 'restricted');
  assert.equal(schemeStatus(manifest, 'absent'), 'absent');
  assert.equal(schemeStatus(manifest, 'HTTPS'), 'web');
});

test('regeneration replaces only unmodified generated rules and preserves custom ability settings', (t) => {
  const root = temporary(t);
  const { schemeMarker } = require('../../packages/@expo/cli/src/run/harmony/host-template.cjs');
  const host = path.join(root, 'harmony');
  const file = path.join(host, 'entry/src/main/module.json5');
  const record = path.join(host, schemeMarker);
  const exp = {
    name: 'Demo',
    harmony: { bundleName: 'dev.example.app' },
    scheme: ['stale', 'edited', 'restricted'],
  };
  prepareHostSkeleton(host, exp);
  assert.deepEqual(read(record), { version: 1, ability: 'EntryAbility', schemes: exp.scheme });
  const manifest = read(file);
  const main = manifest.module.abilities[0];
  const edited = main.skills.find((skill) => skill.uris?.[0].scheme === 'edited');
  Object.assign(edited.uris[0], { host: 'secure.example', pathStartWith: 'login' });
  const custom = link({ scheme: 'manual' });
  const https = { ...link({ scheme: 'https', host: 'verified.example' }), domainVerify: true };
  const restricted = link({ scheme: 'restricted', host: 'only.example' });
  const secondary = {
    name: 'SecondaryAbility',
    exported: false,
    skills: [link({ scheme: 'stale', path: 'child' })],
  };
  const extension = {
    name: 'Partner',
    srcEntry: './ets/Partner.ets',
    type: 'form',
    exported: false,
  };
  manifest.module.querySchemes.push('outbound');
  main.label = '$string:custom';
  main.skills.push(custom, https, restricted);
  manifest.module.abilities.push(secondary);
  manifest.module.extensionAbilities.push(extension);
  fs.writeFileSync(file, JSON.stringify(manifest));
  const next = { ...exp, scheme: ['edited', 'manual', 'restricted', 'new'] };
  prepareHostSkeleton(host, next);
  const rebuilt = read(file).module;
  assert.deepEqual(rebuilt.querySchemes, manifest.module.querySchemes);
  assert.deepEqual(rebuilt.abilities[0].skills, [
    home,
    edited,
    custom,
    https,
    restricted,
    link({ scheme: 'new' }),
  ]);
  assert.equal(rebuilt.abilities[0].label, '$string:custom');
  assert.deepEqual(rebuilt.abilities[1], secondary);
  assert.deepEqual(rebuilt.extensionAbilities, [extension]);
  assert.deepEqual(read(record).schemes, ['new']);
  assert.deepEqual(prepareHostSkeleton(host, next).changed, []);
  prepareHostSkeleton(host, { ...exp, scheme: [] });
  assert.deepEqual(read(file).module.abilities[0].skills, [
    home,
    edited,
    custom,
    https,
    restricted,
  ]);
  assert.deepEqual(read(record).schemes, []);
});

test('missing ownership state leaves manual custom links alone; linked or corrupt state aborts safely', (t) => {
  const root = temporary(t);
  const { schemeMarker } = require('../../packages/@expo/cli/src/run/harmony/host-template.cjs');
  const host = path.join(root, 'harmony');
  const file = path.join(host, 'entry/src/main/module.json5');
  const record = path.join(host, schemeMarker);
  const exp = { name: 'Demo', harmony: { bundleName: 'dev.example.app' } };
  prepareHostSkeleton(host, { ...exp, scheme: 'legacy' });
  fs.unlinkSync(record);
  prepareHostSkeleton(host, exp);
  assert.deepEqual(getSchemes(read(file)), ['legacy']);
  const before = fs.readFileSync(file);
  fs.writeFileSync(record, '{}');
  assert.throws(() => prepareHostSkeleton(host, { ...exp, scheme: 'foo' }), /Invalid generated/);
  fs.unlinkSync(record);
  fs.symlinkSync(file, record);
  assert.throws(() => prepareHostSkeleton(host, { ...exp, scheme: 'foo' }), /link/);
  assert.ok(fs.readFileSync(file).equals(before));
});

test('clean prebuild starts fresh and leaves the previous customized manifest in its backup', (t) => {
  const root = temporary(t);
  const { prebuild } = require('../../packages/@expo/cli/src/run/harmony/prebuild.cjs');
  const host = path.join(root, 'harmony');
  const relative = 'entry/src/main/module.json5';
  const exp = { name: 'Demo', harmony: { bundleName: 'dev.example.app' }, scheme: 'new' };
  prepareHostSkeleton(host, exp);
  const old = read(path.join(host, relative));
  old.module.abilities[0].skills.push(link({ scheme: 'manual', host: 'only.example' }));
  fs.writeFileSync(path.join(host, relative), JSON.stringify(old));
  prebuild(root, ['--clean', '--no-install'], (_app, _args, opts) =>
    prepareHostSkeleton(opts.destination, exp)
  );
  assert.deepEqual(getSchemes(read(path.join(host, relative))), ['new']);
  const folder = fs
    .readdirSync(path.join(root, '.expo'))
    .find((name) => name.startsWith('harmony-backup-'));
  assert.deepEqual(read(path.join(root, '.expo', folder, 'harmony', relative)), old);
});

test('a manually edited JSON5 rule in a secondary ability cannot be widened by prebuild', (t) => {
  const root = temporary(t);
  const host = path.join(root, 'harmony');
  const file = path.join(host, 'entry/src/main/module.json5');
  const exp = { name: 'Demo', harmony: { bundleName: 'dev.example.app' } };
  prepareHostSkeleton(host, exp);
  const manifest = read(file);
  const secondary = {
    name: 'Account',
    skills: [link({ scheme: 'limited', host: 'login.example', path: 'redirect' })],
  };
  manifest.module.abilities.push(secondary);
  fs.writeFileSync(file, '// DevEco project\n' + JSON.stringify(manifest));
  prepareHostSkeleton(host, { ...exp, scheme: ['limited', 'free'] });
  const updated = read(file);
  assert.deepEqual(getSchemes(updated), ['free']);
  assert.deepEqual(updated.module.abilities[1], secondary);
});
