// Inventory the installed SDK's runtime declarations, independently of the test catalog.
const path = require('node:path');
const fs = require('node:fs');
const ts = require('typescript');
const app = path.resolve(__dirname, '../..');
// Prepare the same type augmentations that the development CLI uses.
require('../../../../tools/harmony/companion/local.cjs')(app);
const src = path.join(app, 'src');
const dirs = fs.readdirSync(src).filter((name) => fs.existsSync(path.join(src, name, 'meta.ts')));
const exists = fs.existsSync;
const companionRoot = path.resolve(app, '../../packages');
const ids = require('../../../../tools/harmony/companion/modules.json');
// expo/devtools re-exports its public API from the installed @expo/devtools.
const sdkPackages = new Set([...Object.keys(ids), '@expo/devtools']);
function sdkSource(file) {
  if (file === path.join(app, '.expo/types/expo-harmony.d.ts')) return true;
  const dep = file.split('/node_modules/').at(-1);
  if (dep === file) return file.startsWith(companionRoot + '/');
  const name = dep
    .split('/')
    .slice(0, dep.startsWith('@') ? 2 : 1)
    .join('/');
  return sdkPackages.has(name);
}
const entries = [];
for (const id of dirs) {
  const meta = fs.readFileSync(path.join(src, id, 'meta.ts'), 'utf8');
  const name = meta.match(/packageName["']?:\s*['"]([^'"]+)/)[1];
  const dir = fs.realpathSync(path.join(app, 'node_modules', name));
  sdkPackages.add(name);
  const companion = ids[name] && path.join(companionRoot, ids[name]);
  const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json')));
  if (require('./scope.cjs').native.has(id)) continue; // Native service has no JS API. Its probe calls it from ArkTS.
  const add = (sub, file) => {
    const target = path.resolve(dir, file);
    if (!exists(target)) throw Error('Missing declarations: ' + target);
    entries.push({ id, name: name + sub, file: target });
  };
  if (id === 'expo-log-box') {
    add('/diagnostics', path.join(companion, 'overlay/diagnostics.d.ts'));
    add('/utils', 'utils.d.ts');
    continue;
  }
  const platformEntry = {
    'expo-dev-client': 'src/DevClient.harmony.ts',
    'expo-network-addons': 'src/index.harmony.ts',
    'expo-dev-launcher': 'index.d.ts',
  }[id];
  if (platformEntry) {
    add('', path.join(companion, 'overlay', platformEntry));
    continue;
  }
  add(
    '',
    id === 'expo-processing'
      ? pkg.main
      : pkg.exports?.['.']?.types || pkg.types || pkg.main.replace(/\.js$/, '.d.ts')
  );
  for (const [sub, value] of Object.entries(pkg.exports || {})) {
    if (
      !value.types ||
      !/^\.\/(legacy|next|kv-store|community\/[^/]+|swift-ui|jetpack-compose|swift-ui\/modifiers|jetpack-compose\/modifiers)$/.test(
        sub
      )
    )
      continue;
    add(sub.slice(1), value.types);
  }
  for (const sub of {
    expo: ['fetch', 'devtools', 'dom', 'dom/global'],
    'expo-observe': ['integrations/react-navigation'],
    'expo-router': [
      'react-navigation',
      'link',
      'js-stack',
      'js-tabs',
      'ui',
      'native-stack',
      'stack',
      'tabs',
      'drawer',
      'unstable-native-tabs',
      'unstable-split-view',
      'head',
      'js-top-tabs',
    ],
    'expo-auth-session': ['providers/google', 'providers/facebook'],
  }[id] || []) {
    const f = [
      sub + '.d.ts',
      sub + '/index.d.ts',
      'build/' + sub + '.d.ts',
      'build/' + sub + '/index.d.ts',
    ].find((f) => exists(path.join(dir, f)));
    if (!f) throw new Error('Missing declaration for ' + id + '/' + sub);
    add('/' + sub, f);
  }
}
const program = ts.createProgram(
  [...entries.map((e) => e.file), path.join(app, '.expo/types/expo-harmony.d.ts')],
  {
    skipLibCheck: true,
    paths: {
      'expo-modules-core': [
        fs.realpathSync(path.join(app, 'node_modules/expo-modules-core/build/index.d.ts')),
      ],
      'expo-dev-menu': [path.join(app, 'node_modules/expo-dev-menu/build/DevMenu.d.ts')],
    },

    allowJs: true,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ESNext,
    jsx: ts.JsxEmit.ReactJSX,
    types: [],
    noEmit: true,
  }
);
const c = program.getTypeChecker();
const F = ts.SymbolFlags;
function deref(s) {
  return s.flags & F.Alias ? c.getAliasedSymbol(s) : s;
}
function isHidden(s) {
  const tags = s.getJsDocTags(c);
  if (s.name.startsWith('_') && s.name !== '_default') return true;
  const declarations = s.declarations || [];
  return (
    declarations.length > 0 &&
    declarations.every((d) =>
      ts.getJSDocTags(d).some((t) => ['internal', 'hidden', 'private'].includes(t.tagName.text))
    )
  );
}
function signature(t) {
  return c
    .typeToString(t, undefined, ts.TypeFormatFlags.NoTruncation)
    .replace(/import\("[^"]+"\)\./g, '')
    .slice(0, 210);
}
function row(s, t, kind, key) {
  const calls = t.getCallSignatures();
  const visible = calls.filter((sig) => !sig.getJsDocTags().some((t) => t.name === 'hidden'));
  const call = [...(visible.length ? visible : calls)].sort(
    (a, b) => a.minArgumentCount - b.minArgumentCount
  )[0];
  const desc = ts
    .displayPartsToString(s.getDocumentationComment(c))
    .replace(/\s+/g, ' ')
    .slice(0, 220);
  return {
    key,
    kind,
    sig: signature(t),
    desc,
    min: call?.minArgumentCount,
    args: call?.parameters.map((p) => p.name),
    deprecated: s.getJsDocTags(c).some((tag) => tag.name === 'deprecated') || undefined,
  };
}
function inspect({ file, ...entry }) {
  const source = program.getSourceFile(file);
  if (!source) throw Error('No source: ' + file);
  const root = c.getSymbolAtLocation(source);
  if (!root) return { ...entry, api: [] };
  const api = [];
  function walk(symbol, prefix = '', depth = 0) {
    const name = prefix + symbol.name;
    // The legacy Calendar module re-exports this enum using export type only.
    // Its runtime enum is provided by expo, not this legacy subpath.
    if (entry.name === 'expo-calendar/legacy' && name === 'PermissionStatus') return;
    const s = deref(symbol);
    if (
      !(s.flags & F.Value) ||
      (!['Camera', 'router'].includes(name) && (isHidden(symbol) || isHidden(s))) ||
      s.name === 'prototype'
    )
      return;
    const dec = s.valueDeclaration ?? s.declarations?.[0];
    if (!dec) return;
    const t = c.getTypeOfSymbolAtLocation(s, dec);
    let kind =
      s.flags & F.Enum
        ? 'enum'
        : s.flags & F.Class
          ? 'class'
          : t.getCallSignatures().length
            ? /^use[A-Z]/.test(symbol.name)
              ? 'hook'
              : /^[A-Z]/.test(symbol.name)
                ? 'component'
                : 'call'
            : 'value';
    if (s.flags & F.Module && !(s.flags & (F.Class | F.Function | F.Enum)) && depth < 2) {
      const symbols = c.getExportsOfModule(s);
      if (symbols.length) {
        for (const item of symbols) walk(item, name + '.', depth + 1);
        return;
      }
    }
    if (kind === 'value' && t.isUnion() && s.name === 'prototype') return;
    if (kind === 'class' && /Type$/.test(name) && ['expo', 'expo-modules-core'].includes(entry.id))
      return;
    api.push(row(s, t, kind, name));
    if (kind === 'component' || kind === 'class') {
      const props =
        kind === 'component'
          ? t.getCallSignatures()[0]?.parameters?.[0]
          : c.getDeclaredTypeOfSymbol(s).getProperty('props');
      if (props) {
        const propType = c.getNonNullableType(c.getTypeOfSymbolAtLocation(props, dec));
        const propsList = propType.getProperties().filter((x) => {
          const pd = x.valueDeclaration ?? x.declarations?.[0];
          return (
            pd &&
            sdkSource(pd.getSourceFile().fileName) &&
            !isHidden(x) &&
            !['children', 'key', 'ref'].includes(x.name)
          );
        });
        if (propsList.length)
          api.at(-1).props = propsList.map((p) => {
            const type = c.getTypeOfSymbolAtLocation(p, p.valueDeclaration ?? p.declarations[0]);
            const options = (type.isUnion() ? type.types : [type])
              .filter((t) => t.isStringLiteral() || t.isNumberLiteral())
              .map((t) => t.value)
              .slice(0, 10);
            return {
              name: p.name,
              sig: signature(type),
              options: options.length ? options : undefined,
            };
          });
      }
    }
    function members(type, instance, owner = name, level = 0) {
      for (const prop of type.getProperties()) {
        const d = prop.valueDeclaration ?? prop.declarations?.[0];
        if (
          !d ||
          isHidden(prop) ||
          [
            'prototype',
            'constructor',
            'defaultProps',
            'displayName',
            'propTypes',
            'contextType',
            'context',
            'render',
            'setState',
            'forceUpdate',
            'refs',
            'props',
            ...(kind === 'class' && c.getDeclaredTypeOfSymbol(s).getProperty('setState')
              ? ['state']
              : []),
          ].includes(prop.name) ||
          /^component(Will|Did)|^UNSAFE_|^shouldComponent/.test(prop.name)
        )
          continue;
        if (
          ts.getCombinedModifierFlags(d) &
          (ts.ModifierFlags.Private | ts.ModifierFlags.Protected)
        )
          continue;
        const from = d.getSourceFile().fileName;
        if (!sdkSource(from) || from.includes('/react-navigation/core/')) continue;
        if (
          from.includes('/expo-modules-core/') &&
          !['expo', 'expo-modules-core'].includes(entry.id) &&
          from.endsWith('EventEmitter.d.ts')
        )
          continue;
        const publicType = c.getTypeOfSymbolAtLocation(prop, d);
        const method =
          publicType.getCallSignatures().length > 0 ||
          (publicType.isUnion() && publicType.types.every((t) => t.getCallSignatures().length));
        if (!method && !instance && kind !== 'value' && kind !== 'class') continue;
        if (
          prop.name.startsWith('UNSAFE_') ||
          prop.name.startsWith('getDerivedState') ||
          ['onError', 'contextType'].includes(prop.name)
        )
          continue;
        api.push(
          row(
            prop,
            publicType,
            instance ? (method ? 'method' : 'property') : method ? 'static' : 'field',
            owner + (instance ? '#' : '.') + prop.name
          )
        );
        if (
          !instance &&
          entry.id === 'expo-router' &&
          ['Stack', 'NativeTabs', 'Tabs', 'Drawer', 'Link'].includes(name) &&
          level < 2 &&
          /^[A-Z]/.test(prop.name)
        ) {
          members(publicType, false, owner + '.' + prop.name, level + 1);
        }
      }
    }
    if (kind === 'class') members(c.getDeclaredTypeOfSymbol(s), true);
    if (['class', 'value', 'component'].includes(kind)) members(t, false);
  }
  for (const exp of c.getExportsOfModule(root)) walk(exp);
  const events = {
    'expo-video': [['VideoPlayerEvents.types', 'VideoPlayerEvents', 'VideoPlayer']],
    'expo-audio': [
      ['AudioModule.types', 'AudioEvents', 'AudioPlayer'],
      ['AudioModule.types', 'RecordingEvents', 'AudioRecorder'],
      ['AudioModule.types', 'AudioPlaylistEvents', 'AudioPlaylist'],
      ['AudioStream.types', 'AudioStreamEvents', 'AudioStream'],
    ],
    'expo-app-metrics': [['types', 'NetworkRequestObserverEvents', 'NetworkRequestObserver']],
  };
  for (const [module, contract, owner] of events[entry.name] ?? []) {
    const sf = program.getSourceFile(path.join(path.dirname(file), module + '.d.ts'));
    const decl = sf?.statements.find(
      (d) => ts.isTypeAliasDeclaration(d) && d.name.text === contract
    );
    if (!decl) throw Error('Missing event declaration ' + contract);
    for (const event of c.getTypeAtLocation(decl).getProperties()) {
      if (!isHidden(event))
        api.push(
          row(event, c.getTypeOfSymbolAtLocation(event, decl), 'event', owner + '#' + event.name)
        );
    }
  }
  return {
    ...entry,
    api: [...new Map(api.map((x) => [x.key, x])).values()].sort((a, b) =>
      a.key.localeCompare(b.key)
    ),
  };
}
module.exports = entries.map(inspect);
if (require.main === module) console.log(JSON.stringify(module.exports, null, 2));
