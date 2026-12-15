const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');
const JSON5 = require('json5');
const { addScheme, removeScheme } = require('../src/harmonyManifest.cjs');

function loadEditor() {
  const source = fs.readFileSync(path.join(__dirname, '../src/harmonyJson.ts'), 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });
  const root = fs.mkdtempSync(path.join(__dirname, '.json-editor-'));
  try {
    const file = path.join(root, 'editor.cjs');
    fs.writeFileSync(file, compiled.outputText);
    return require(file);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
const { renderJsonChange } = loadEditor();

function change(source, update) {
  const before = JSON5.parse(source);
  const after = JSON5.parse(source);
  update(after);
  const result = renderJsonChange(source, before, after);
  assert.deepEqual(JSON5.parse(result), after);
  assert.deepEqual(before, JSON5.parse(source));
  return result;
}

test('keeps app.json strict and preserves CRLF, tabs and old escapes', () => {
  const source =
    '{\r\n\t"expo": {\r\n\t\t"name": "A\\u0020B",\r\n\t\t"scheme": "old"\r\n\t}\r\n}\r\n';
  const result = change(source, (data) => {
    data.expo.harmony = { scheme: ['demo', 'custom'] };
  });
  assert.deepEqual(JSON.parse(result).expo.harmony.scheme, ['demo', 'custom']);
  assert.ok(result.startsWith(source.split('"old"')[0] + '"old",\r\n\t\t"harmony": {'));
  assert.doesNotMatch(result, /(?<!\r)\n/);
  assert.ok(result.endsWith('\r\n}\r\n'));
});

test('inserts a single field after a trailing comment and keeps the remaining bytes intact', () => {
  const source =
    "// manifest\n{\n  expo: {\n    name: 'Keep', // , ]\n    harmony: {\n      bundleName: 'org.test' // unchanged\n    },\n  },\n}\n";
  const result = change(source, (data) => {
    data.expo.harmony.scheme = 'sample';
  });
  assert.equal(
    result,
    source.replace("'org.test' // unchanged", "'org.test', // unchanged\n      scheme: 'sample'")
  );
  assert.equal(
    change(result, () => {}),
    result
  );
});

test('retains escaped strings and comments while changing between string and array', () => {
  const single = "{scheme: '\\u0061', other: 0xF, nested: {scheme: 'untouched'}}";
  const list = change(single, (data) => {
    data.scheme = ['a', 'b'];
  });
  assert.equal(list, single.replace("'\\u0061'", "['\\u0061', 'b']"));
  for (const keep of ['a', 'b', 'c', 'other']) {
    const source = "{scheme: [ 'a', /* , ] */ \"b\", // C\n 'c', ], other: 'x'}";
    const result = change(source, (data) => {
      data.scheme = keep;
    });
    assert.ok(result.includes('/* , ] */'));
    assert.ok(result.includes('// C'));
    assert.ok(result.endsWith(", other: 'x'}"));
    if (keep === 'b') assert.ok(result.includes('"b"'));
  }
});

test('keeps the sidecar strict for append, removal and a final empty array', () => {
  let source = '{"version":1,"schemes":[]}';
  for (const desired of [['a'], ['a', 'b'], ['b'], ['z'], []]) {
    source = change(source, (data) => {
      data.schemes = desired;
    });
    assert.deepEqual(JSON.parse(source), { version: 1, schemes: desired });
  }
});

const unrelated = "{ name:'Untouched', skills: [{ actions: ['other'], uris: [{scheme:'keep'}] }] }";
const header = "{module:{mainElement:'EntryAbility',abilities:[" + unrelated + ',';
const first = "{ actions:['ohos.want.action.home'], entities:['entity.system.home'] }";
const link = (uris) =>
  "{actions:['ohos.want.action.viewData'],entities:['entity.system.browsable'],uris:[" +
  uris +
  ']}';

test('edits only the chosen ability including when skills must be added', () => {
  for (const body of [
    "{name:'EntryAbility'}",
    "{name:'EntryAbility', skills: [/* empty */]}",
    "{name:'EntryAbility', skills: [\n  " + first + ', // old skill, ]\n]}',
    "{name:'EntryAbility', skills: [" + first + ' /* no trailing comma */]}',
  ]) {
    const input = header + body + ']}}';
    const result = change(input, (data) => assert.equal(addScheme(data, 'sample'), true));
    assert.ok(result.startsWith(header));
    if (body.includes(first)) assert.ok(result.includes(first));
    for (const comment of ['// old skill, ]', '/* empty */', '/* no trailing comma */'])
      if (input.includes(comment)) assert.ok(result.includes(comment));
  }
});

test('removes single, first, middle and trailing skills and nested URIs while keeping unrelated entries', () => {
  const drop = link("{scheme:'drop'}");
  const nested = link("{scheme:'drop'}, /* , */ {scheme:'Keep'}, {scheme:'drop'},");
  for (const entries of [
    [drop],
    [drop, first],
    [first, drop],
    [first, drop, nested],
    [drop, nested, first, drop],
    [first, nested],
  ]) {
    for (const trailing of ['', ',']) {
      const source =
        header +
        "{name:'EntryAbility',skills:[// before\n" +
        entries.join(', /* not, a token */ ') +
        trailing +
        ' // after\n]}]}}';
      const result = change(source, (data) => assert.equal(removeScheme(data, 'drop'), true));
      assert.ok(result.startsWith(header));
      assert.ok(result.includes('// before'));
      assert.ok(result.includes('// after'));
      if (entries.includes(nested)) assert.ok(result.includes("/* , */ {scheme:'Keep'}"));
      if (entries.includes(first)) assert.ok(result.includes(first));
    }
  }
});

test('rejects stale data, executable source, duplicate keys and nonrepresentable edits', () => {
  const input = "{scheme:'one'}";
  assert.throws(
    () => renderJsonChange(input, { scheme: 'stale' }, { scheme: 'two' }),
    /does not match/
  );
  assert.throws(() =>
    renderJsonChange('{scheme:(globalThis.executed=true)}', { scheme: true }, { scheme: 'x' })
  );
  assert.equal(globalThis.executed, undefined);
  assert.throws(
    () =>
      change("{scheme:'a',scheme:'b'}", (data) => {
        data.scheme = 'c';
      }),
    /Duplicate/
  );
  assert.throws(
    () =>
      change(input, (data) => {
        data.harmony = { scheme: [undefined] };
      }),
    /did not produce/
  );
});

test('allows case normalization during removal and collapses simple arrays without stray spaces', () => {
  const source = "{scheme: [' DEMO ', 'old', 'later'], version: 3}";
  const result = change(source, (data) => {
    data.scheme = ['demo', 'later'];
  });
  assert.equal(
    change(result, (data) => {
      data.scheme = 'later';
    }),
    "{scheme: 'later', version: 3}"
  );
  assert.equal(
    change("{scheme:'old'}", (data) => {
      data.scheme = [];
    }),
    '{scheme:[]}'
  );
});
