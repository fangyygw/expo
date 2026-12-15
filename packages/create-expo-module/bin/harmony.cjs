// Compatibility entry for callers of the first -oh release. All creation now
// goes through the same CLI and SDK 57 template renderer.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

function createModule(app, name, local = true) {
  if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(name) || name.length < 2)
    throw new Error('Expected a lowercase module name, e.g. my-sensor');
  const manifest = path.join(app, 'package.json');
  const customDir =
    local && fs.existsSync(manifest)
      ? JSON.parse(fs.readFileSync(manifest, 'utf8')).expo?.autolinking?.nativeModulesDir
      : undefined;
  const out = path.resolve(app, local ? customDir || 'modules' : '.', name);
  if (fs.existsSync(out)) throw new Error('EEXIST: ' + out);
  execFileSync(
    process.execPath,
    [
      path.join(__dirname, 'create-expo-module.js'),
      name,
      local ? '--local' : '--standalone',
      ...(local ? ['--barrel'] : []),
      '--yes',
      '--no-install',
      '--no-git',
    ],
    { cwd: app, env: { ...process.env, INIT_CWD: app } }
  );
  return out;
}
module.exports = { createModule };
if (require.main === module) require('./create-expo-module.js');
