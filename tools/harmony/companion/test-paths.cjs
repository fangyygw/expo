// Test the checked-in overlays against the installed Expo versions. Never
// write test doubles or compiled files inside an upstream npm package.
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const repo = path.resolve(__dirname, '../../..');
const app = path.join(repo, 'apps/expo-example');
const fromApp = createRequire(path.join(app, 'package.json'));
const renderer = createRequire(path.join(repo, 'packages/jest-expo/package.json'))(
  'react-test-renderer'
);
const { modules } = require('./local.cjs')(app);

function file(relative) {
  if (path.isAbsolute(relative)) return relative;
  const [pkg, ...parts] = relative.split('/');
  const mod = modules[pkg];
  if (!mod) throw Error('Unknown test module ' + pkg);
  if (parts[0] === 'harmony' || parts[0] === 'common') return path.join(mod.dir, ...parts);
  if (mod.files.includes(parts.join('/'))) return path.join(mod.dir, 'overlay', ...parts);
  return path.join(mod.source, ...parts);
}
function resolveOverlay(abs) {
  for (const item of Object.values(modules)) {
    const rel = path.relative(item.source, abs);
    if (item.files.includes(rel)) return path.join(item.dir, 'overlay', rel);
    const original = path.relative(path.join(item.dir, 'overlay'), abs);
    if (!original.startsWith('..') && !fs.existsSync(abs)) return path.join(item.source, original);
  }
  return abs;
}
module.exports = { fromApp, repo, renderer, modules, file, resolveOverlay };
