// expo prebuild and expo build:harmony --prepare-only use the same renderer and autolinking code.
// Explicit prebuild always targets harmony/ and never redirects to a separate host.
const fs = require('node:fs');
const path = require('node:path');
const { buildHap } = require('./build-hap.cjs');
const { inspectOutput, marker } = require('./host-template.cjs');
const { inlineProfile, withProjectSigning } = require('./signing.cjs');

function prebuild(app, args, generate = buildHap) {
  const destination = path.resolve(app, 'harmony');
  const existing = inspectOutput(destination);
  if (existing && !existing.isDirectory())
    throw new Error('Expected a directory at ' + destination);
  const populated = existing && fs.readdirSync(destination).length > 0;
  const stamp = path.join(destination, marker);
  if (
    populated &&
    (!inspectOutput(stamp)?.isFile() ||
      fs.readFileSync(stamp, 'utf8').replace('\r\n', '\n') !== 'create-expo\n')
  ) {
    throw new Error(
      'Cannot prebuild over an unmanaged harmony directory. Move it aside or use expo build:harmony --prepare-only for a separate host.'
    );
  }
  const flags = ['--prepare-only'];
  if (!args.includes('--no-install')) flags.push('--bundle');
  if (args.includes('--dev-client')) flags.push('--dev-client');
  // Keep the previous project, including any custom code, when explicitly regenerating.
  // A failed generation must leave a usable existing project at its original path.
  let backup;
  const original = populated && args.includes('--clean') ? inlineProfile(destination) : undefined;
  if (populated && args.includes('--clean')) {
    const cache = path.resolve(app, '.expo');
    inspectOutput(cache);
    fs.mkdirSync(cache, { recursive: true });
    backup = fs.mkdtempSync(path.join(cache, 'harmony-backup-'));
    fs.renameSync(destination, path.join(backup, 'harmony'));
  }
  try {
    withProjectSigning(destination, original, () => generate(app, flags, { destination }));
    if (backup) {
      const signing = path.join(backup, 'harmony', 'signing');
      if (inspectOutput(signing)?.isDirectory())
        fs.renameSync(signing, path.join(destination, 'signing'));
    }
  } catch (error) {
    if (backup) {
      if (fs.existsSync(destination)) fs.renameSync(destination, path.join(backup, 'incomplete'));
      fs.renameSync(path.join(backup, 'harmony'), destination);
    }
    throw error;
  }
  if (backup) console.log('Previous Harmony project saved at ' + path.join(backup, 'harmony'));
  return 'Prepared HarmonyOS project at ' + destination;
}
module.exports = { prebuild };
