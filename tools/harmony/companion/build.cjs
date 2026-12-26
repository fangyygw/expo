// Local-only SDK assembly. No publish or application manifest writes.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { parseArgs } = require('node:util');
const tar = require('tar');
const upstream = require('./upstream.json');
const { exportWorkspace, buildWorkspace } = require('./workspace.cjs');
const { inventory, build, tools } = require('./pack.cjs');
const { verifyRegistry } = require('./verify.cjs');
const root = path.resolve(__dirname, '../../..');

function prepareReference(folder, archives) {
  const pins = Object.entries(upstream);
  if (pins.length !== tools.size + 1 || !upstream.expo || [...tools].some((k) => !upstream[k]))
    throw Error('Incorrect SDK toolchain pins');
  if (!archives) {
    archives = folder;
    execFileSync(
      'npm',
      [
        'pack',
        '--ignore-scripts',
        '--prefer-offline',
        '--loglevel=error',
        ...pins.map(([n, m]) => n + '@' + m.version),
      ],
      { cwd: folder, stdio: 'inherit' }
    );
  }
  for (const [name, pin] of pins) {
    const file = path.join(archives, pin.filename);
    const integrity =
      'sha512-' + createHash('sha512').update(fs.readFileSync(file)).digest('base64');
    if (integrity !== pin.integrity) throw Error('Official tarball integrity mismatch: ' + name);
    if (name === 'expo') continue;
    const dest = path.join(folder, 'node_modules', name);
    fs.mkdirSync(dest, { recursive: true });
    tar.extract({ cwd: dest, file, strip: 1, sync: true, strict: true });
  }
  return path.join(archives, upstream.expo.filename);
}

function run(options) {
  const out = options.output && path.resolve(options.output);
  if (out && fs.existsSync(out)) throw Error('Choose an unused output directory: ' + out);
  const parent = out ? path.dirname(out) : path.join(root, '.expo', 'harmony-companions');
  fs.mkdirSync(parent, { recursive: true });
  if (options['rebuild-hars'])
    execFileSync('pnpm', ['et', 'harmony-build-packages'], { cwd: root, stdio: 'inherit' });
  execFileSync('pnpm', ['--filter', inventory().get('@expo/cli').pkg.name, 'exec', 'taskr', 'build'], {
    cwd: root,
    stdio: 'inherit',
  });
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-official-tools-'));
  const stage = fs.mkdtempSync(path.join(parent, 'sdk57-'));
  try {
    const official = prepareReference(temp, options.upstream && path.resolve(options.upstream));
    const sources = path.join(stage, 'source');
    const registry = path.join(stage, 'registry');
    exportWorkspace(sources, inventory());
    const independent = buildWorkspace(sources, path.join(sources, 'dist'));
    const prepared = JSON.parse(fs.readFileSync(path.join(sources, 'dist/modules.json'), 'utf8'));
    build({ output: registry, official, template: temp, sources, prepared });
    const report = verifyRegistry(registry, official, independent);
    if (report.companions !== Object.keys(independent).length || report.packages !== tools.size + 1)
      throw Error('Incomplete release');
    fs.writeFileSync(path.join(stage, 'verification.json'), JSON.stringify(report, null, 2) + '\n');
    if (out) fs.renameSync(stage, out);
    console.log(report);
    console.log('Source workspace', path.join(out || stage, 'source'));
    console.log('Local registry', path.join(out || stage, 'registry'));
  } catch (e) {
    fs.rmSync(stage, { recursive: true, force: true });
    throw e;
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

if (require.main === module) {
  const { values } = parseArgs({
    options: {
      output: { type: 'string' },
      upstream: { type: 'string' },
      'rebuild-hars': { type: 'boolean' },
      help: { type: 'boolean' },
    },
  });
  if (values.help)
    console.log(
      'pnpm harmony:companions [--rebuild-hars] [--upstream <pinned tarball directory>] [--output <new directory>]'
    );
  else run(values);
}
module.exports = { prepareReference };
