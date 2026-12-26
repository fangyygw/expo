// Bundle the SDK catalog via the app's real Harmony resolver. A JS export can
// exist while its selected implementation throws, discards props or needs DOM.
const { execFileSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ts = require('typescript');

const root = path.resolve(__dirname, '../..');
const app = path.join(root, 'apps/expo-example');
const json = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

function entries() {
  const names = new Set();
  for (const dir of fs.readdirSync(path.join(app, 'src'))) {
    const file = path.join(app, 'src', dir, 'api.config.json');
    if (!fs.existsSync(file)) continue;
    for (const item of json(file).cases) names.add(item.entry);
  }
  if (!names.has('expo-router/unstable-native-tabs') || !names.has('@expo/ui/community/pager-view'))
    throw new Error('Missing component probes in the SDK catalog');
  return [...names].sort();
}

function bundle(names) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-component-audit-'));
  const entry = 'audit-entries-' + randomUUID() + '.js';
  const file = path.join(app, entry);
  const map = path.join(temp, 'app.map');
  const loaders = names.map((name) => '() => require(' + JSON.stringify(name) + ')');
  fs.writeFileSync(file, 'globalThis.__audit = [' + loaders.join(',\n') + '];\n', { flag: 'wx' });
  try {
    execFileSync(
      process.execPath,
      [
        'node_modules/expo/bin/cli',
        'export:embed',
        '--entry-file',
        entry,
        '--platform',
        'harmony',
        '--dev',
        'false',
        '--bundle-output',
        path.join(temp, 'app.js'),
        '--sourcemap-output',
        map,
        '--assets-dest',
        path.join(temp, 'assets'),
        '--max-workers',
        '2',
      ],
      {
        cwd: app,
        env: { ...process.env, CI: '1', EXPO_OFFLINE: '1', EXPO_NO_TELEMETRY: '1' },
        stdio: ['ignore', 'inherit', 'inherit'],
      }
    );
    return json(map);
  } finally {
    fs.unlinkSync(file);
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

// Only inspect real calls, not documentation examples or commented-out code.
function nativeViews(file, code) {
  const names = new Set();
  function visit(node) {
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 'requireNativeView'
    ) {
      const [moduleName, viewName] = node.arguments;
      if (
        moduleName &&
        ts.isStringLiteral(moduleName) &&
        moduleName.text === 'ExpoUI' &&
        viewName &&
        ts.isStringLiteral(viewName)
      )
        names.add('ExpoUI_' + viewName.text);
    }
    ts.forEachChild(node, visit);
  }
  visit(ts.createSourceFile(file, code, ts.ScriptTarget.Latest));
  return names;
}

function inspect(map, views) {
  const sources = new Map();
  for (const [index, name] of map.sources.entries()) {
    const normalized = '/' + name.replaceAll('\\', '/');
    const file = normalized.split('/packages/')[1]?.replace('/overlay/', '/');
    if (file && /\.[jt]sx?$/.test(file) && typeof map.sourcesContent?.[index] === 'string')
      sources.set(file, map.sourcesContent[index]);
  }
  for (const segment of ['expo-router/build/native-tabs/', 'expo-ui/src/community/']) {
    if (![...sources.keys()].some((s) => s.startsWith(segment)))
      throw new Error('Missing Metro source content for ' + segment);
  }
  const findings = [];
  for (const [file, code] of sources) {
    const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true);
    const report = (node, reason) =>
      findings.push({
        file,
        line: source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1,
        reason,
      });
    function visit(node) {
      if (
        ts.isThrowStatement(node) &&
        ts.isBlock(node.parent) &&
        node.parent.statements[0] === node &&
        ts.isFunctionLike(node.parent.parent) &&
        /unsupported platform|not implemented on/i.test(node.getText(source))
      ) {
        report(node, 'unconditional platform error');
      }
      if (
        ts.isCallExpression(node) &&
        node.expression.getText(source) === 'console.warn' &&
        /without a mask|actions won't fire/.test(node.getText(source))
      ) {
        report(node, 'declared behavior is disabled');
      }
      if (file.startsWith('expo-ui/src/community/')) {
        if (
          (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) &&
          /^(input|select|div|button|span)$/.test(node.tagName.getText(source))
        ) {
          report(node, 'browser element <' + node.tagName.getText(source) + '>');
        }
        // Community controls can pull in a SwiftUI host transitively. Check the
        // imported component's native view against the actual Harmony registry.
        if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
          const id = node.moduleSpecifier.text;
          if (/^\.\.\/\.\.\/swift-ui\/[A-Z][\w]*$/.test(id)) {
            const dir = path.posix.join(path.posix.dirname(file), id);
            const target = dir + '/index.tsx';
            if (sources.has(dir + '/index.harmony.tsx') || !sources.has(target)) return;
            for (const view of nativeViews(target, sources.get(target))) {
              if (!Object.hasOwn(views, view)) report(node, 'unregistered view ' + view);
            }
          }
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(source);
  }
  return findings;
}

module.exports = { inspect };
if (require.main === module) {
  const names = entries();
  const views = json(path.join(root, 'packages/expo-ui/expo-module.config.json')).harmony.views;
  const findings = inspect(bundle(names), views);
  for (const row of findings) console.log(row.file + ':' + row.line, row.reason);
  console.log(
    'Catalog entries bundled',
    names.length,
    'Source files to review',
    new Set(findings.map((f) => f.file)).size
  );
  if (findings.length && process.argv.includes('--check')) process.exitCode = 1;
}
