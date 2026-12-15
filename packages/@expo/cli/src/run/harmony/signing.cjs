const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { inspectOutput } = require('./host-template.cjs');

const instructions =
  'Open the harmony project in DevEco Studio > File > Project Structure > Signing Configs. ' +
  'Select the default product, enable Automatically generate signature and click OK. ' +
  'Then run expo run:harmony again. For CI, set EXPO_HARMONY_SIGNING_CONFIG_FILE.';

function parseProfile(file) {
  try {
    return require('json5').parse(fs.readFileSync(file, 'utf8'));
  } catch {
    // A parser exception can contain part of a password or a signing key.
    throw new Error('Cannot read HarmonyOS signing configuration: ' + file);
  }
}

function inlineProfile(host) {
  const file = path.join(host, 'build-profile.json5');
  if (!inspectOutput(file)?.isFile()) return;
  const raw = fs.readFileSync(file, 'utf8');
  if (!raw.includes('signingConfig')) return;
  const config = parseProfile(file);
  if (config.app?.signingConfigs?.length) return { file, raw, config };
}

// Host generation rewrites build-profile.json5. Preserve a developer's own
// DevEco settings even when building unsigned, or if a build step fails.
function withProjectSigning(host, previous, action) {
  if (!previous) return action();
  const file = path.join(host, 'build-profile.json5');
  let completed = false;
  try {
    const result = action();
    completed = true;
    return result;
  } finally {
    let contents = previous.raw;
    const info = inspectOutput(file);
    if (completed && info?.isFile()) {
      const { modules } = parseProfile(file);
      if (JSON.stringify(modules) !== JSON.stringify(previous.config.modules)) {
        contents = JSON.stringify({ ...previous.config, modules }, null, 2) + '\n';
      }
    }
    if (completed || previous.file === file) {
      if (info?.isFile()) fs.chmodSync(file, 0o600);
      fs.writeFileSync(file, contents, { mode: 0o600 });
    }
  }
}

function autoProfile(app, bundleName) {
  if (!/^[A-Za-z][A-Za-z0-9_.]*$/.test(bundleName)) throw new Error('Invalid harmony.bundleName');
  return path.join(app, '.expo', 'harmony-signing', bundleName, 'build-profile.json5');
}

function findSigning(
  app,
  host,
  { release = false, bundleName, project = inlineProfile(host) } = {}
) {
  const override = process.env.EXPO_HARMONY_SIGNING_CONFIG_FILE;
  const native = path.join(app, 'harmony');
  const files = override
    ? [path.resolve(app, override)]
    : [
        project?.file ?? (host !== native && inlineProfile(native)?.file),
        path.join(native, 'signing', 'signing-config.json5'),
        path.join(host, 'signing', 'signing-config.json5'),
        path.join(app, 'signing', 'signing-config.json5'),
        !release && bundleName && autoProfile(app, bundleName),
      ].filter(Boolean);
  const file = files.find((candidate) => fs.existsSync(candidate));
  if (!file) {
    if (override)
      throw new Error(
        'Missing HarmonyOS signing config. EXPO_HARMONY_SIGNING_CONFIG_FILE does not exist: ' +
          files[0]
      );
    return;
  }
  const config = file === project?.file ? project.config : parseProfile(file);
  const configs = config.app?.signingConfigs;
  if (!override && bundleName && file === autoProfile(app, bundleName) && !configs?.length) return;
  const named = config.app?.products?.find((p) => p.name === 'default')?.signingConfig;
  const selected =
    Array.isArray(configs) &&
    (named
      ? configs.find((c) => c.name === named)
      : (configs.find((c) => c.name === (release ? 'release' : 'debug')) ??
        configs.find((c) => c.name === 'default') ??
        (configs.length === 1 ? configs[0] : undefined)));
  if (!selected?.name || !selected.material) {
    throw new Error(
      'No matching app.signingConfigs for the default product in ' + file + '. ' + instructions
    );
  }
  const material = { ...selected.material };
  for (const key of ['storeFile', 'certpath', 'profile']) {
    const value = material[key];
    const resolved =
      typeof value === 'string' &&
      value &&
      (value.startsWith('~/')
        ? path.join(os.homedir(), value.slice(2))
        : path.resolve(path.dirname(file), value));
    if (!resolved || !fs.statSync(resolved, { throwIfNoEntry: false })?.isFile()) {
      throw new Error(
        'Missing signing material ' + key + ' referenced by ' + file + '. ' + instructions
      );
    }
    material[key] = resolved;
  }
  return { ...selected, material };
}

module.exports = { inlineProfile, withProjectSigning, findSigning, autoProfile, instructions };
