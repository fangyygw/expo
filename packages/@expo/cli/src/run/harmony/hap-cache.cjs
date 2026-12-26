// Cache only unsigned HAPs. Metro and the Expo plugin pipeline always run first.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { execToolSync } = require('./spawn.cjs');

function fingerprint(host, archives, toolchain) {
  const hash = crypto.createHash('sha256');
  hash.update(JSON.stringify(toolchain));
  const file = (key, location) => {
    const data = fs.readFileSync(location);
    hash.update(JSON.stringify([key, data.length])).update(data);
  };
  function visit(dir, relative) {
    for (const item of fs
      .readdirSync(dir, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name))) {
      const key = path.join(relative, item.name);
      const location = path.join(dir, item.name);
      if (
        ['.hvigor', '.cxx', 'build', 'oh_modules', 'node_modules', '.git', '.idea'].includes(
          item.name
        ) ||
        key === 'index.map' ||
        item.name === 'BuildProfile.ets' ||
        item.name === 'oh-package-lock.json5'
      )
        continue;
      if (item.isDirectory()) visit(location, key);
      else if (item.isFile()) file(key, location);
      else throw new Error('Unexpected linked build input ' + key);
    }
  }
  visit(host, '');
  for (const [name, archive] of Object.entries(archives).sort(([a], [b]) => a.localeCompare(b))) {
    if (fs.statSync(archive).isDirectory()) visit(archive, name);
    else file(name, archive);
  }
  return hash.digest('hex');
}

function cacheFor(app, host, archives, provider, env, buildMode = 'debug') {
  const buildPath = path.join(
    host,
    'entry/build/default/outputs/default/entry-default-unsigned.hap'
  );
  const version = execToolSync(execFileSync, 'hvigorw', ['--version'], {
    cwd: host,
    env,
    encoding: 'utf8',
  }).trim();
  const fingerprintHash = fingerprint(host, archives, [
    buildMode,
    version,
    env.DEVECO_SDK_HOME,
    process.platform,
    process.arch,
    process.version,
  ]);
  function transfer(mode) {
    return execFileSync(
      process.execPath,
      [__filename, mode, provider, app, buildPath, fingerprintHash, buildMode],
      { cwd: app, env, encoding: 'utf8' }
    )
      .trim()
      .endsWith('CACHE_OK');
  }
  return { restore: () => transfer('restore'), store: () => transfer('store') };
}

async function transfer(
  mode,
  provider,
  projectRoot,
  buildPath,
  fingerprintHash,
  buildMode = 'debug'
) {
  const plugin = require(provider).default;
  const params = {
    platform: 'harmony',
    projectRoot,
    buildPath,
    fingerprintHash,
    runOptions: { buildMode, signed: false },
  };
  const digest = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
  if (mode === 'restore') {
    const source = await plugin.resolveBuildCache(params);
    if (
      !source ||
      !fs.existsSync(source + '.sha256') ||
      digest(source) !== fs.readFileSync(source + '.sha256', 'utf8')
    )
      return false;
    fs.mkdirSync(path.dirname(buildPath), { recursive: true });
    fs.copyFileSync(source, buildPath);
  } else {
    const stored = await plugin.uploadBuildCache(params);
    if (!stored) return false;
    fs.writeFileSync(stored + '.sha256', digest(buildPath));
  }
  return true;
}
module.exports = { fingerprint, cacheFor, transfer };
if (require.main === module)
  transfer(...process.argv.slice(2)).then((ok) => console.log(ok ? 'CACHE_OK' : 'CACHE_MISS'));
