const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');

function copySources(root, dest) {
  for (const dir of ['AppScope', 'entry/src/main']) {
    const source = path.join(root, dir);
    if (!fs.statSync(source).isDirectory())
      throw new Error('Missing Harmony source tree: ' + source);
    fs.cpSync(source, path.join(dest, dir), {
      recursive: true,
      filter(file) {
        const name = path.basename(file);
        return (
          ![
            'rawfile',
            'signing',
            'oh_modules',
            '.hvigor',
            '.cxx',
            'build',
            'local.properties',
          ].includes(name) &&
          !/\.(?:p12|p7b|cer|keystore|jks|har|hap)$/.test(name) &&
          !fs.lstatSync(file).isSymbolicLink()
        );
      },
    });
  }
}
function generate(project, build, options = {}) {
  const projectRoot = path.resolve(project || process.cwd());
  const patchRoot = options.patchRoot || 'cng-patches';
  const source = path.join(projectRoot, 'harmony');
  const patch = path.join(projectRoot, patchRoot, 'harmony.patch');
  const stage = fs.mkdtempSync(path.join(projectRoot, '.harmony-patch-'));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-patch-'));
  try {
    const prev = process.env.EXPO_HARMONY_PATCH_BASE;
    try {
      process.env.EXPO_HARMONY_PATCH_BASE = stage;
      build(projectRoot, ['--prepare-only'], { destination: stage });
    } finally {
      if (prev === undefined) delete process.env.EXPO_HARMONY_PATCH_BASE;
      else process.env.EXPO_HARMONY_PATCH_BASE = prev;
    }
    copySources(stage, path.join(tmp, 'original'));
    copySources(source, path.join(tmp, 'modified'));
    const diff = spawnSync(
      'git',
      [
        'diff',
        '--no-index',
        '--no-ext-diff',
        '--no-color',
        '--src-prefix=a/',
        '--dst-prefix=b/',
        '--binary',
        'original',
        'modified',
      ],
      { cwd: tmp, maxBuffer: 32 * 1024 * 1024 }
    );
    if (diff.status !== 0 && diff.status !== 1)
      throw diff.error || new Error(diff.stderr.toString());
    if (diff.stdout.length === 0) {
      fs.rmSync(patch, { force: true });
      return null;
    }
    fs.mkdirSync(path.dirname(patch), { recursive: true });
    if (
      fs.lstatSync(path.dirname(patch)).isSymbolicLink() ||
      fs.lstatSync(patch, { throwIfNoEntry: false })?.isSymbolicLink()
    )
      throw new Error('Refusing linked patch output');
    fs.writeFileSync(patch, diff.stdout);
    if (options.clean) {
      fs.rmSync(source, { recursive: true, force: true });
    }
    return patch;
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.rmSync(stage, { recursive: true, force: true });
  }
}

function apply(project, host, options = {}) {
  const projectRoot = path.resolve(project || process.cwd());
  const hostRoot = path.resolve(host);
  const patchRoot = options.patchRoot || 'cng-patches';
  const patch = path.join(projectRoot, patchRoot, 'harmony.patch');
  if (
    (process.env.EXPO_HARMONY_PATCH_BASE &&
      path.resolve(process.env.EXPO_HARMONY_PATCH_BASE) === hostRoot) ||
    !fs.existsSync(patch) ||
    !fs.statSync(patch).size
  )
    return;
  const prefix = spawnSync('git', ['rev-parse', '--show-prefix'], { cwd: hostRoot, encoding: 'utf8' });
  const dir = prefix.status === 0 ? prefix.stdout.trim() : '';
  const run = (...args) =>
    spawnSync('git', ['apply', '-p2', ...(dir ? ['--directory=' + dir] : []), ...args, patch], {
      cwd: hostRoot,
      encoding: 'utf8',
    });
  const check = run('--check');
  if (check.status !== 0) {
    if (run('--check', '--reverse').status === 0) return;
    throw check.error || new Error(check.stderr);
  }
  const result = run();
  if (result.status !== 0) throw result.error || new Error(result.stderr);
}
module.exports = { generate, apply };
