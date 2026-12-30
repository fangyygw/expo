const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const ts = require('typescript');
const { copy, write } = require('./archive.cjs');
const { npmVersion } = require('./release-version.cjs');
const {scopeOf,sdkName,sdkScope} = require(fs.existsSync(path.join(__dirname,'sdk-names.cjs'))
  ? './sdk-names.cjs' : '../../../packages/@expo/cli/src/run/harmony/sdk-names.cjs');
const root = path.resolve(__dirname, '../../../packages');
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

function input(dir, file) {
  if (
    path.isAbsolute(file) ||
    file.includes('\\') ||
    file
      .split('/')
      .some((s) => !s || s.startsWith('.') || s === 'node_modules' || s === 'oh_modules')
  )
    throw Error('Invalid companion file: ' + file);
  const f = path.join(dir, file);
  if (
    !fs.statSync(f, { throwIfNoEntry: false })?.isFile() ||
    fs.realpathSync(f) !== path.join(fs.realpathSync(dir), file)
  )
    throw Error('Missing or linked companion file: ' + f);
  return f;
}

// The folder follows the SDK repository, while the npm name follows
// the public import. These are independent for @expo/ui and scoped tools.
function validDirectory(key) {
  return typeof key === 'string' && /^(?:@expo\/)?[a-z][a-z0-9-]*$/.test(key);
}
function nativePeer(pkg, oh, dependency) {
  if (!scopeOf(oh.name) || scopeOf(dependency) !== scopeOf(oh.name)) return;
  return sdkName(scopeOf(pkg.name), dependency.split('/')[1]);
}

function validatePackage({ dir, pkg, h }, name = h.upstream, scope=scopeOf(pkg.name)) {
  if (
    scope === '@expo' || pkg.name !== sdkName(scope, name) ||
    pkg.private !== undefined ||
    pkg.publishConfig?.access !== 'public' ||
    !Array.isArray(pkg.files) ||
    !pkg.files.length ||
    pkg.peerDependencies?.[name] !== h?.version ||
    h?.companion !== 1 ||
    h.upstream !== name ||
    !/^\d+\.\d+\.\d+-oh\.[1-9]\d*$/.test(pkg.version) ||
    pkg.version.split('-oh.')[0] !== h.version
  )
    throw Error('Incompatible companion identity: ' + name);
  for (const file of pkg.files) {
    if (
      !/^[\w.-]+(?:\/[\w.-]+)*$/.test(file) ||
      file
        .split('/')
        .some(
          (part) => part.startsWith('.') || ['node_modules', 'oh_modules', 'signing'].includes(part)
        ) ||
      /\.(p12|p7b|jks|keystore|hap)$/.test(file)
    )
      throw Error('Invalid companion file: ' + file);
  }
  if (!h.native && !h.overlay?.length && !h.plugin) throw Error('Empty companion: ' + name);
  if (h.compile && !['commonjs', 'esm'].includes(h.compile))
    throw Error('Unknown output format for ' + name);
  if (h.node && h.compile !== 'commonjs') throw Error('Node entry must use CommonJS: ' + name);
  if (!!h.plugin !== fs.existsSync(path.join(dir, 'app.plugin.js')))
    throw Error('Missing or undeclared plugin: ' + name);
  if (!!h.types !== fs.existsSync(path.join(dir, 'harmony.d.ts')))
    throw Error('Missing or undeclared types: ' + name);
  if (!!h.moduleTypes !== fs.existsSync(path.join(dir, 'harmony-modules.d.ts')))
    throw Error('Missing or undeclared moduleTypes: ' + name);
  if (fs.lstatSync(dir).isSymbolicLink()) throw Error('Linked companion directory: ' + name);
  for (const f of h.overlay ?? []) input(dir, 'overlay/' + f);
  if (h.exports !== undefined) {
    if (typeof h.exports !== 'object' || h.exports === null || Array.isArray(h.exports))
      throw Error('Invalid companion exports: ' + name);
    const overlaySet = new Set(h.overlay ?? []);
    for (const [subpath, target] of Object.entries(h.exports)) {
      if (
        !/^\.\/[a-z0-9][a-z0-9/-]*$/.test(subpath) ||
        subpath.endsWith('/') ||
        subpath.includes('//') ||
        typeof target !== 'string' ||
        !overlaySet.has(target)
      )
        throw Error('Invalid companion export ' + subpath + ' in ' + name);
    }
  }
  if (h.native) {
    const config = read(input(dir, 'expo-module.config.json'));
    if (
      config.platforms?.length !== 1 ||
      config.platforms[0] !== 'harmony' ||
      !config.harmony ||
      config.android ||
      config.apple
    )
      throw Error('Invalid Harmony-only module config: ' + name);
    input(dir, 'harmony/library/oh-package.json5');
  }
}
function definitions(inventory) {
  const defs = new Map();
  const expected = read(path.join(__dirname, 'modules.json'));
  const names = new Set();
  for (const [name, key] of Object.entries(expected)) {
    if (!validDirectory(key) || names.has(key)) throw Error('Invalid companion directory: ' + key);
    names.add(key);
    const dir = path.join(root, key);
    const pkg = read(input(dir, 'package.json'));
    const h = pkg.harmony;
    validatePackage({ dir, pkg, h }, name, sdkScope(inventory.get('expo').pkg.name));
    defs.set(name, { dir, pkg, h });
  }
  // Ignore the Expo entry, SDK tools and upstream references, but never
  // silently leave an authored companion out of the release.
  for (const file of fs.globSync(['*/package.json', '@expo/*/package.json'], { cwd: root })) {
    const key = path.dirname(file).split(path.sep).join('/');
    if (!names.has(key) && read(path.join(root, file)).harmony?.companion === 1)
      throw Error('Unregistered companion: ' + key);
  }
  const h = read(path.join(__dirname, 'entry.json'));
  const entry = inventory.get('expo');
  if (h.upstream !== 'expo' || entry.pkg.version.split('-oh.')[0] !== h.version)
    throw Error('Entry SDK version mismatch');
  defs.set('expo', { dir: entry.dir, pkg: entry.pkg, h });
  return defs;
}

function compile(src, dest, format, incremental = false) {
  if (
    incremental &&
    fs.statSync(dest, { throwIfNoEntry: false })?.mtimeMs >= fs.statSync(src).mtimeMs
  )
    return;
  const es = format === 'esm';
  const result = ts.transpileModule(fs.readFileSync(src, 'utf8'), {
    fileName: src,
    reportDiagnostics: true,
    compilerOptions: {
      target: ts.ScriptTarget.ESNext,
      module: es ? ts.ModuleKind.ESNext : ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
      verbatimModuleSyntax: es,
    },
  });
  for (const diagnostic of result.diagnostics ?? []) {
    if (diagnostic.category === ts.DiagnosticCategory.Error)
      throw Error(src + ': ' + ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, result.outputText);
}

function buildModule(def, out) {
  const { dir, pkg, h } = def;
  const name = h.upstream;
  const files = [];
  const record = {
    name: pkg.name,
    version: h.version,
    revision: npmVersion(pkg.version),
    native: !!h.native,
    plugin: !!h.plugin,
    files,
  };
  const config = path.join(dir, 'expo-module.config.json');
  const native = fs.existsSync(config) && read(config).harmony;
  if (!!native !== !!h.native) throw Error('Native module mismatch: ' + name);
  if (native) {
    const origin = path.join(dir, 'harmony');
    const profile = read(input(origin, 'build-profile.json5'));
    if (
      profile.app?.signingConfigs?.length ||
      /storePassword|keyPassword/.test(JSON.stringify(profile))
    )
      throw Error('Unexpected signing material: ' + name);
    const oh = read(input(origin, 'library/oh-package.json5'));
    const archive = input(origin, 'library.har');
    const har = JSON.parse(
      execFileSync('tar', ['-xOf', archive, 'package/oh-package.json5'], { encoding: 'utf8' })
    );
    if (
      oh.name !== sdkName(scopeOf(oh.name), name) ||
      oh.version !== pkg.version ||
      har.name !== oh.name ||
      har.version !== oh.version ||
      har.metadata?.debug !== false
    )
      throw Error('Rebuild the release HAR for ' + name + '@' + pkg.version);
    if(oh.name!==pkg.name)record.ohPackageName=oh.name;
    record.requires=[];
    for(const key of Object.keys(oh.dependencies??{})){
      const peer=nativePeer(pkg,oh,key);
      if(!peer)continue;
      if(har.dependencies?.[key]!==oh.dependencies[key])
        throw Error('Stale HAR dependency '+key+' in '+name);
      record.requires.push(peer);
    }
    record.requires.sort();
    if (name === 'expo') {
      const nativeFiles = [
        'AppScope',
        'hvigor',
        'hvigorfile.ts',
        'build-profile.json5',
        'oh-package.json5',
        'library.har',
        'library/Index.ets',
        'library/hvigorfile.ts',
        'library/build-profile.json5',
        'library/oh-package.json5',
        'library/src',
        'entry',
        'cpp',
      ];
      for (const f of nativeFiles) {
        if ((f === 'entry' || f === 'cpp') && !fs.existsSync(path.join(origin, f))) continue;
        copy(path.join(origin, f), path.join(out, 'harmony', f));
      }
      write(out, 'expo-module.config.json', {
        platforms: ['harmony'],
        harmony: native,
      });
    }
  }
  for (const file of h.overlay ?? []) {
    if (
      !/^(?:src\/.+\.[cm]?[jt]sx?|[\w-]+\.harmony\.js|diagnostics\.js)$/.test(file) ||
      /__\w+__|\.d\.ts$|\.(test|spec|ios|android|web|macos)\./.test(file) ||
      files.includes(file)
    )
      throw Error('Unexpected Harmony overlay: ' + file);
    const src = input(dir, name === 'expo' ? file : 'overlay/' + file);
    if (name === 'expo') copy(src, path.join(out, 'overlay', file));
    files.push(file);
    if (h.compile && file.startsWith('src/')) {
      const js = 'build/' + file.slice(4).replace(/\.tsx?$/, '.js');
      compile(src, path.join(out, 'overlay', js), h.compile);
      files.push(js);
    }
  }
  files.sort();
  if (h.node) record.node = true;
  if (h.cpp) {
    record.cpp = h.cpp;
    for (const file of h.cpp) {
      if (!/^[\w.-]+\.(?:h|cpp)$/.test(file)) throw Error('Invalid shared native input: ' + file);
      input(dir, 'common/' + file);
    }
  }
  if (h.babelPlugin) {
    const src = input(dir, 'plugin/src/babel-plugin.ts');
    record.babelPlugin = 'plugin/build/babel-plugin.js';
    compile(src, path.join(out, record.babelPlugin), 'commonjs');
  }
  if (h.plugin) {
    input(dir, 'app.plugin.js');
    if (h.pluginOptions) input(dir, 'plugin/options.json');
    for (const helper of h.helpers ?? []) {
      if (!/^[\w/-]+\.ts$/.test(helper)) throw Error('Invalid plugin helper: ' + helper);
      const file = 'plugin/src/' + helper;
      const src = input(dir, file);
      compile(src, path.join(out, 'plugin/build', helper.replace(/\.ts$/, '.js')), 'commonjs');
    }
  }
  if (h.exports) {
    record.exports = Object.fromEntries(
      Object.entries(h.exports).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    );
  }
  if (h.types) {
    record.types = 'harmony.d.ts';
    input(dir, record.types);
  }
  if (h.moduleTypes) {
    record.moduleTypes = 'harmony-modules.d.ts';
    input(dir, record.moduleTypes);
  }
  return record;
}
module.exports = {
  validatePackage,
  definitions,
  buildModule,
  input,
  compile,
  validDirectory,
  nativePeer,scopeOf,sdkName,sdkScope,
};
