const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '../..');
const local = fs.existsSync(
  path.join(root, 'packages/expo-modules-autolinking/bin/expo-modules-autolinking.js')
);
function packageDir(app, name) {
  if (local && fs.existsSync(path.join(root, 'packages', name, 'package.json')))
    return path.join(root, 'packages', name);
  return path.dirname(require.resolve(name + '/package.json', { paths: [app, __dirname] }));
}
function linking(app, ...args) {
  const cli = path.join(
    packageDir(app, 'expo-modules-autolinking'),
    'bin/expo-modules-autolinking.js'
  );
  return execFileSync(process.execPath, [cli, ...args, '--platform', 'harmony'], {
    cwd: app,
    encoding: 'utf8',
    maxBuffer: 8 * 1024 * 1024,
  });
}
function resolve(app) {
  const { modules } = JSON.parse(linking(app, 'resolve', '--json'));
  const byName = new Map();
  for (const mod of modules) {
    if (!mod.harPath || !mod.ohPackageName)
      throw new Error('Rebuild expo-modules-autolinking for HarmonyOS');
    if (byName.has(mod.ohPackageName))
      throw new Error('Duplicate OHPM dependency ' + mod.ohPackageName);
    byName.set(mod.ohPackageName, mod);
  }
  for (const mod of modules)
    for (const [dep, version] of Object.entries(mod.dependencies)) {
      if (dep.startsWith('@expo-rnoh/') && byName.get(dep)?.ohPackageVersion !== version)
        throw new Error(mod.packageName + ' requires ' + dep + '@' + version);
    }
  return modules;
}
module.exports = { linking, resolve, packageDir };
