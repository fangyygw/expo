// Only loaded by packages/expo in a source checkout. Metro and autolinking
// use the same paths, including before the first library.har has been built.
const fs = require('node:fs');
const path = require('node:path');
const { definitions, compile } = require('./modules.cjs');
const { inventory } = require('./pack.cjs');
const {
  packageRoot,
  linkPlugins,
  writeTypes,
} = require('../../../packages/@expo/cli/src/run/harmony/companion.cjs');
const cache = new Map();

module.exports = function readLocal(projectRoot) {
  const app = fs.realpathSync(projectRoot);
  if (cache.has(app)) return cache.get(app);
  const pkgs = inventory();
  const expo = pkgs.get('expo').dir;
  if (
    packageRoot(app, 'expo') !== expo ||
    !packageRoot(app, '@react-native-oh/react-native-harmony')
  )
    return;
  const cli = pkgs.get('@expo/cli').dir;
  const sources = { expo };
  const modules = { expo: { source: expo, dir: expo, files: [] } };
  const plugins = {};
  for (const [name, { pkg, h, dir }] of definitions(pkgs)) {
    if (name === 'expo') continue;
    const source = packageRoot(app, name) ?? packageRoot(expo, name) ?? packageRoot(cli, name);
    if (!source) continue;
    const actual = JSON.parse(fs.readFileSync(path.join(source, 'package.json'), 'utf8'));
    if (actual.name !== name || actual.version !== h.version)
      throw Error(
        'Expected ' +
          name +
          '@' +
          h.version +
          ' in ' +
          app +
          ', found ' +
          actual.name +
          '@' +
          actual.version
      );
    sources[name] = source;
    const files = [...(h.overlay ?? [])];
    if (h.compile) {
      for (const f of h.overlay ?? []) {
        if (!f.startsWith('src/')) continue;
        const js = 'build/' + f.slice(4).replace(/\.tsx?$/, '.js');
        compile(path.join(dir, 'overlay', f), path.join(dir, 'overlay', js), h.compile, true);
        files.push(js);
      }
    }
    for (const file of h.helpers ?? []) {
      compile(
        path.join(dir, 'plugin/src', file),
        path.join(dir, 'plugin/build', file.replace(/\.ts$/, '.js')),
        'commonjs',
        true
      );
    }
    const item = { ...h, dir, source, files, name: pkg.name, revision: pkg.version };
    if (h.babelPlugin) {
      item.babelPlugin = 'plugin/build/babel-plugin.js';
      compile(
        path.join(dir, 'plugin/src/babel-plugin.ts'),
        path.join(dir, item.babelPlugin),
        'commonjs',
        true
      );
    }
    if (h.types) item.types = 'harmony.d.ts';
    if (h.moduleTypes) item.moduleTypes = 'harmony-modules.d.ts';
    modules[name] = item;
    if (item.node || item.plugin) plugins[name] = item;
  }
  // Bind plugin dependencies only for the repository's own module projects.
  linkPlugins(null, sources, plugins, (_, item) => item.dir);
  writeTypes(app, null, modules, (item) => item.dir);
  const result = { root: app, modules };
  cache.set(app, result);
  return result;
};
if (require.main === module) {
  if (!module.exports(process.cwd())) throw Error('No Harmony development workspace found');
}
