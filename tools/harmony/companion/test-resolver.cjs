// For a relative import missing from the overlay, follow the same source
// relationship as Metro. Some upstream packages ship only compiled JS.
const fs = require('node:fs');
const path = require('node:path');
const repo = path.resolve(__dirname, '../../..');
const app = path.join(repo, 'apps/expo-example/node_modules');
const moduleDirs = require('./modules.json');
const names = Object.fromEntries(Object.entries(moduleDirs).map(([n, k]) => [k, n]));
const companionExports = new Map();
for (const [upstream, key] of Object.entries(moduleDirs)) {
  const pkgPath = path.join(repo, 'packages', key, 'package.json');
  if (!fs.existsSync(pkgPath)) continue;
  const h = JSON.parse(fs.readFileSync(pkgPath, 'utf8')).harmony;
  if (h?.exports) {
    for (const [subpath, target] of Object.entries(h.exports)) {
      if (subpath.startsWith('./')) {
        companionExports.set(
          upstream + '/' + subpath.slice(2),
          path.join(repo, 'packages', key, 'overlay', target)
        );
      }
    }
  }
}
module.exports = function resolve(request, options) {
  if (companionExports.has(request)) {
    return companionExports.get(request);
  }
  const base = path.relative(path.join(repo, 'packages'), options.basedir);
  const parts = base.split(path.sep);
  const key = parts.splice(0, parts[0] === '@expo' ? 2 : 1).join('/');
  const [layer, ...rest] = parts;
  const upstream = names[key];
  if (upstream && layer === 'overlay' && request.startsWith('.')) {
    try {
      return options.defaultResolver(request, options);
    } catch (e) {
      const dir = path.join(app, upstream, ...rest);
      const actual = fs.existsSync(path.join(app, upstream, 'src'))
        ? dir
        : path.join(app, upstream, 'build', ...rest.slice(1));
      return options.defaultResolver(path.resolve(actual, request), options);
    }
  }
  const file = options.defaultResolver(request, options);
  const prefix =
    path.sep + 'node_modules' + path.sep + 'expo-router' + path.sep + 'build' + path.sep;
  if (file.includes(prefix)) {
    const shadow = path.join(
      repo,
      'packages',
      'expo-router',
      'overlay',
      'build',
      file.split(prefix).at(-1)
    );
    if (fs.existsSync(shadow)) return shadow;
  }
  return file;
};
