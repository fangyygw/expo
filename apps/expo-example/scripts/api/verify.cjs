const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const ts = require('typescript');

const src = path.resolve(__dirname, '../../src');
const modules = fs
  .readdirSync(src)
  .filter((id) => fs.existsSync(path.join(src, id, 'meta.ts')))
  .sort();
const catalog = fs.readFileSync(path.join(src, 'validation/apiCatalog.ts'), 'utf8');
const publicDetail = fs.readFileSync(path.join(src, 'validation/PublicDetail.tsx'), 'utf8');

function loadModuleConfig(dir) {
  const cfgPath = fs.existsSync(path.join(dir, 'config.tsx'))
    ? path.join(dir, 'config.tsx')
    : path.join(dir, 'config.ts');
  assert.ok(fs.existsSync(cfgPath), 'Missing config.ts(x) for ' + path.basename(dir));
  const source = fs.readFileSync(cfgPath, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.React,
    },
  });
  const exp = {};
  const stubReq = () => new Proxy({}, { get: () => () => null });
  new Function('exports', 'require', outputText)(exp, stubReq);
  const secEntry = Object.entries(exp).find(
    ([, v]) => Array.isArray(v) && v.length > 0 && v[0] && Array.isArray(v[0].data)
  );
  assert.ok(secEntry, 'Missing sections array in ' + cfgPath);
  return { cfgPath, sections: secEntry[1], methodCases: exp.methodCases };
}

function loadScenarioCaseIds() {
  const scenPath = path.join(src, 'validation/scenarios.ts');
  const source = fs.readFileSync(scenPath, 'utf8');
  const m = source.match(/export const scenarioCaseIds[\s\S]*?=\s*(\{[\s\S]*?\n\});/);
  assert.ok(m, 'Missing scenarioCaseIds export in validation/scenarios.ts');
  return new Function('return ' + m[1])();
}

function hasScenarioPanels(dir, text) {
  const panels = ['用例说明', '交互测试', 'Result'];
  const hasPanels = (source) => panels.every((label) => source.includes(`eyebrow="${label}"`));
  if (hasPanels(text)) return true;

  // Some modules share the panel layout while each scenario supplies its own test.
  const wrapper = text.match(/import\s*\{\s*(\w+Case)\b[^}]*\}\s*from\s*['"]\.\.\/\1['"]/);
  if (!wrapper) return false;
  const name = wrapper[1];
  const opening = text.match(new RegExp(`<${name}\\s+([^>]+)`))?.[1];
  if (!opening?.includes('spec={') || !opening.includes('execute={')) return false;
  const source = fs.readFileSync(path.join(dir, name + '.tsx'), 'utf8');
  return hasPanels(source) && source.includes('<CaseResult') && source.includes('run(execute)');
}

const scenarioCaseIds = loadScenarioCaseIds();

let routes = 0,
  total = 0,
  scenarios = 0;
for (const id of modules) {
  const dir = path.join(src, id);
  const files = fs
    .readdirSync(path.join(dir, 'cases'))
    .filter((f) => f.endsWith('.tsx'))
    .sort();
  assert.ok(files.length, 'No cases for ' + id);
  const ids = new Set(files.map((f) => f.slice(0, -4)));
  const { sections, methodCases } = loadModuleConfig(dir);

  const configIds = new Set();
  sections.forEach((sec, si) => {
    const code = 'F-' + String(si + 1).padStart(2, '0');
    assert.equal(sec.id, code, `Section id mismatch in ${id}: expected ${code}, got ${sec.id}`);
    assert.ok(
      sec.title.startsWith(code + ' '),
      `Section title mismatch in ${id}: "${sec.title}" must start with "${code} "`
    );
    sec.data.forEach((item, ii) => {
      const expectedId = code + '-' + String(ii + 1).padStart(3, '0');
      assert.equal(
        item.id,
        expectedId,
        `Non-sequential case id in ${id}: expected ${expectedId}, got ${item.id}`
      );
      assert.ok(!configIds.has(item.id), `Duplicate case id ${item.id} in ${id} config`);
      configIds.add(item.id);
    });
  });

  const orphans = [...ids].filter((caseId) => !configIds.has(caseId));
  const missing = [...configIds].filter((caseId) => !ids.has(caseId));
  assert.deepEqual(orphans, [], `Orphan case files in ${id}: ${orphans.join(', ')}`);
  assert.deepEqual(missing, [], `Missing case files in ${id}: ${missing.join(', ')}`);

  if (methodCases) {
    for (const [method, target] of Object.entries(methodCases)) {
      assert.ok(ids.has(target), `methodCases["${method}"] -> missing ${id}/cases/${target}.tsx`);
    }
  }

  for (const file of files) {
    const fileId = file.slice(0, -4);
    const text = fs.readFileSync(path.join(dir, 'cases', file), 'utf8');
    const scenMatch = text.match(/<ScenarioCase\s+moduleId="([^"]+)"\s+index=\{(\d+)\}/);
    if (scenMatch) {
      const smod = scenMatch[1];
      const idx = Number(scenMatch[2]);
      assert.equal(smod, id, `${id}/${file} references wrong moduleId ${smod}`);
      assert.equal(
        scenarioCaseIds[smod]?.[idx],
        fileId,
        `${id}/${file} index ${idx} does not match scenarioCaseIds[${smod}][${idx}]=${scenarioCaseIds[smod]?.[idx]}`
      );
      scenarios++;
    } else if (scenarioCaseIds[id]?.includes(fileId)) {
      assert.match(text, /export default/, id + '/' + file);
      assert.ok(hasScenarioPanels(dir, text), 'Incomplete standalone scenario ' + id + '/' + file);
      scenarios++;
    }
  }

  total += files.length;
  if (require('./scope.cjs').native.has(id)) continue;
  const cases = JSON.parse(fs.readFileSync(path.join(dir, 'api.config.json'), 'utf8')).cases;
  assert.ok(cases.length, 'Empty catalog ' + id);
  const keys = new Set();
  for (const item of cases) {
    assert.match(item.id, /^F-[23]\d-\d{3}$/);
    assert.equal(item.id.slice(2, 4), String(item.group));
    assert.ok(!ids.has(item.id), 'Duplicate ' + id + ' ' + item.id);
    assert.ok(!keys.has(item.entry + ':' + item.key), 'Duplicate ' + item.entry + ' ' + item.key);
    assert.ok(
      catalog.includes(JSON.stringify(item.entry) + ': ' + require('./loader.cjs')(item.entry)),
      'Missing loader ' + item.entry
    );
    ids.add(item.id);
    keys.add(item.entry + ':' + item.key);
  }
  routes += cases.length;
}

// Verify all linkedCase targets in PublicDetail.tsx resolve to real case files.
for (const m of publicDetail.matchAll(/return\s*\[\s*'([^']+)'\s*,\s*'([^']+)'\s*,/g)) {
  const [, mod, caseId] = m;
  const target = path.join(src, mod, 'cases', caseId + '.tsx');
  assert.ok(fs.existsSync(target), `PublicDetail linkedCase missing: ${mod}/cases/${caseId}.tsx`);
}
for (const m of publicDetail.matchAll(/printCases[^=]*=\s*\{([\s\S]*?)\};/g)) {
  for (const pm of m[1].matchAll(/:\s*\[\s*'([^']+)'/g)) {
    const target = path.join(src, 'expo-print/cases', pm[1] + '.tsx');
    assert.ok(fs.existsSync(target), `PublicDetail printCases missing: expo-print/cases/${pm[1]}.tsx`);
  }
}
for (const caseId of ['F-09-005', 'F-09-006']) {
  const target = path.join(src, 'expo-sqlite/cases', caseId + '.tsx');
  assert.ok(fs.existsSync(target), `PublicDetail sqlite link missing: expo-sqlite/cases/${caseId}.tsx`);
}

console.log({
  modules: modules.length,
  caseFiles: total,
  publicRoutes: routes,
  extraAssertions: scenarios,
});
