// Shipped as expo/harmony/companion-index.cjs. Consumers use the app's actual Expo instance.
const fs = require('node:fs');
const path = require('node:path');

// Earlier create-expo-oh projects use full Harmony packages via pnpm
// overrides. Only Expo itself changed layout when the entry was upgraded.
function legacyIndex(app) {
  const file = path.join(app, 'node_modules/expo-modules-core/package.json');
  if (!fs.existsSync(file)) return;
  const core = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (core.harmony?.alias !== 'expo-modules-core') return;
  const {modules} = JSON.parse(fs.readFileSync(path.join(__dirname, 'catalog.json'), 'utf8'));
  if (core.name !== modules['expo-modules-core']?.name) return;
  const {expo}=modules;
  return {
    root: fs.realpathSync(app),
    modules: { expo: { ...expo, dir: __dirname, source: path.dirname(__dirname) } },
  };
}

module.exports = function readCompanions(app) {
  const legacy = legacyIndex(app);
  if (legacy) return legacy;
  const cache = path.join(fs.realpathSync(app), '.expo', 'harmony');
  const file = path.join(cache, 'resolution.json');
  if (!fs.existsSync(file)) return;
  const index = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (
    index.schema !== 2 ||
    index.sources?.expo !== path.dirname(__dirname) ||
    typeof index.root !== 'string' ||
    !index.modules ||
    index.root !== path.dirname(cache) ||
    !index.dependencies ||
    !fs.existsSync(path.join(index.root, 'node_modules/.expo-rnoh-managed'))
  )
    return;
  const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, 'catalog.json'), 'utf8'));
  const modules = Object.create(null);
  for (const key of Object.keys(index.modules)) {
    const record = catalog.modules[key];
    if (
      !record ||
      record.name !== index.modules[key].name ||
      record.revision !== index.modules[key].revision ||
      record.integrity !== index.modules[key].integrity
    )
      return;
    const dir = key === 'expo' ? __dirname : path.join(index.root, 'node_modules', record.name);
    modules[key] = { ...record, dir, source: index.sources[key] };
  }
  if (!modules.expo || !modules['expo-modules-core']) return;
  return { root: index.root, modules, dependencies: index.dependencies };
};
module.exports.legacyIndex = legacyIndex;
