const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const src = path.resolve(__dirname, '../../src');
const modules = fs.readdirSync(src).filter((id) => fs.existsSync(path.join(src, id, 'meta.ts')));
const catalog = fs.readFileSync(path.join(src, 'validation/apiCatalog.ts'), 'utf8');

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

let routes = 0,
  total = 0,
  scenarios = 0;
for (const id of modules) {
  const dir = path.join(src, id);
  const files = fs.readdirSync(path.join(dir, 'cases')).filter((f) => f.endsWith('.tsx'));
  assert.ok(files.length, 'No cases for ' + id);
  const ids = new Set(files.map((f) => f.slice(0, -4)));
  const menu = ['index.tsx', 'config.tsx', 'config.ts']
    .filter((file) => fs.existsSync(path.join(dir, file)))
    .map((file) => fs.readFileSync(path.join(dir, file), 'utf8'))
    .join('\n');
  for (const key of ids)
    if (key.startsWith('F-11-'))
      assert(menu.includes(key), 'Missing manual test link ' + id + '/' + key);
  total += files.length;
  for (const file of files.filter((x) => x.startsWith('F-12-'))) {
    const text = fs.readFileSync(path.join(dir, 'cases', file), 'utf8');
    if (text.includes('<ScenarioCase')) {
      assert.ok(text.includes('moduleId="' + id + '"'), id + '/' + file);
      assert.ok(text.includes('index={' + (Number(file.slice(-7, -4)) - 1) + '}'), id + '/' + file);
    } else {
      assert.match(text, /export default/, id + '/' + file);
      assert.ok(hasScenarioPanels(dir, text), 'Incomplete standalone scenario ' + id + '/' + file);
    }
    scenarios++;
  }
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
      catalog.includes(
        JSON.stringify(item.entry) + ': () => require(' + JSON.stringify(item.entry) + ')'
      ),
      'Missing loader ' + item.entry
    );
    ids.add(item.id);
    keys.add(item.entry + ':' + item.key);
  }
  routes += cases.length;
}
console.log({
  modules: modules.length,
  caseFiles: total,
  publicRoutes: routes,
  extraAssertions: scenarios,
});
