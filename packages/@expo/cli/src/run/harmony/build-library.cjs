// Build an app's native dependency graph. Each library is a separate Hvigor module and HAR.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { execToolSync, withDevEcoSdkEnv } = require('./spawn.cjs');
function main() {
  const { resolve, packageDir } = require('./modules.cjs');
  const args = process.argv.slice(2);
  const app = path.resolve(args[0]?.startsWith('--') || !args.length ? process.cwd() : args[0]);
  const linked = resolve(app);
  const runtime = path.join(
    process.env.EXPO_RNOH_ROOT || packageDir(app, '@react-native-oh/react-native-harmony'),
    'react_native_openharmony.har'
  );
  return buildLibraries({ app, args, linked, runtime });
}

// The CLI obtains the graph from application autolinking. A library workspace
// can also supply just the package and its native dependencies.
function buildLibraries({ app, args, linked, runtime }) {
  const batchOption = args.indexOf('--batch-modules');
  const requestedBatch =
    batchOption === -1 ? null : new Set((args[batchOption + 1] ?? '').split(','));
  const modules = requestedBatch
    ? linked.filter((mod) => requestedBatch.has(mod.packageName))
    : linked;
  if (requestedBatch && (args.includes('--module') || modules.length !== requestedBatch.size)) {
    throw new Error('Invalid HarmonyOS batch selection. Check the project autolinking results.');
  }
  const index = new Map(modules.map((m) => [m.ohPackageName, m]));
  const single = args.includes('--module');
  const requested = single ? args[args.indexOf('--module') + 1] : undefined;
  const env = withDevEcoSdkEnv(process.env);
  fs.accessSync(runtime);
  function write(file, data) {
    fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
  }
  function run(dir, cmd, args) {
    execToolSync(execFileSync, cmd, args, { env, cwd: dir, stdio: 'inherit' });
  }
  function build(dir, name) {
    run(dir, 'ohpm', ['install']);
    run(dir, 'hvigorw', [
      '--mode',
      'module',
      ...(name ? ['-p', 'module=' + name + '@default'] : []),
      '-p',
      'product=default',
      '-p',
      'buildMode=release',
      '--no-daemon',
      'assembleHar',
    ]);
  }
  function output(src, name) {
    return path.join(src, 'build/default/outputs/default', name + '.har');
  }
  function collect(mod, har) {
    const meta = JSON.parse(
      execFileSync('tar', ['xOf', har, 'package/oh-package.json5'], { encoding: 'utf8' })
    );
    if (
      meta.name !== mod.ohPackageName ||
      meta.version !== mod.ohPackageVersion ||
      meta.metadata?.debug !== false
    )
      throw new Error('Unexpected HAR identity or build mode: ' + mod.packageName);
    for (const [key, value] of Object.entries(mod.dependencies)) {
      if (meta.dependencies?.[key] !== value)
        throw new Error('Invalid published dependency ' + key);
    }
    fs.mkdirSync(path.dirname(mod.harPath), { recursive: true });
    const tmp = mod.harPath + '.' + process.pid + '.tmp';
    fs.copyFileSync(har, tmp);
    fs.renameSync(tmp, mod.harPath);
    console.log('HAR', meta.name, meta.version);
  }
  function nameOf(mod) {
    const name =
      mod.sourceModule?.name ??
      JSON.parse(
        fs.readFileSync(path.join(path.dirname(mod.harPath), 'build-profile.json5'), 'utf8')
      ).modules[0].name;
    if (!/^[a-z][a-z0-9_]*$/.test(name)) throw new Error('Invalid native module name ' + name);
    return name;
  }
  function prepare(mod, stack = new Set(), dir = path.dirname(mod.harPath)) {
    if (mod.sourceModule) return;
    if (stack.has(mod)) throw new Error('Cycle at ' + mod.packageName);
    const deps = path.join(dir, '.deps');
    fs.mkdirSync(deps, { recursive: true });
    const overrides = JSON.parse(
      fs.readFileSync(path.join(dir, 'oh-package.json5'), 'utf8')
    ).overrides;
    for (const [key, rel] of Object.entries(overrides)) {
      const dep = index.get(key);
      if (dep && !fs.existsSync(dep.harPath)) standalone(dep, new Set([...stack, mod]));
      const src = key === '@rnoh/react-native-openharmony' ? runtime : dep?.harPath;
      if (!src || !/^\.\/\.deps\/[a-z0-9-]+\.har$/.test(rel))
        throw new Error('Invalid local HAR dependency ' + key);
      const dst = path.join(dir, rel);
      if (fs.existsSync(dst) && fs.realpathSync(dst) === fs.realpathSync(src)) continue;
      const tmp = dst + '.' + process.pid + '.tmp';
      fs.symlinkSync(path.relative(deps, src), tmp, 'file');
      fs.renameSync(tmp, dst);
    }
  }
  function standalone(mod, stack = new Set()) {
    if (mod.sourceModule) {
      // Local modules have no project wrapper. Use the temporary export project.
      batch([mod]);
      console.log('Output', mod.harPath);
      return;
    }
    const project = path.dirname(mod.harPath);
    const name = nameOf(mod);
    const installed = project.split(path.sep).includes('node_modules');
    // pnpm virtual-store paths contain '+' which Hvigor rejects. Do not run
    // ohpm inside the package manager's store or modify its source files.
    const dir = installed ? path.join(app, '.expo/harmony-modules', name) : project;
    if (installed) {
      fs.mkdirSync(dir, { recursive: true });
      for (const file of [
        'AppScope',
        'hvigor',
        'hvigorfile.ts',
        'build-profile.json5',
        'oh-package.json5',
        'library',
      ]) {
        fs.cpSync(path.join(project, file), path.join(dir, file), {
          recursive: true,
          filter: (file) =>
            ![
              'oh_modules',
              'oh-package-lock.json5',
              'build',
              '.hvigor',
              '.cxx',
              'BuildProfile.ets',
            ].includes(path.basename(file)),
        });
      }
    }
    prepare(mod, stack, dir);
    build(dir, name);
    const result = installed ? { ...mod, harPath: path.join(dir, 'library.har') } : mod;
    collect(result, output(path.join(dir, 'library'), name));
    console.log('Output', result.harPath);
  }
  function batch(selected = modules) {
    // One build invocation shares the compiler and RNOH installation, never a source directory.
    const workspace = path.join(app, '.expo');
    fs.mkdirSync(workspace, { recursive: true });
    const dir = fs.mkdtempSync(path.join(workspace, 'har-build-'));
    try {
      const base = path.join(__dirname, 'library');
      for (const file of ['hvigor', 'hvigorfile.ts', 'AppScope'])
        fs.cpSync(path.join(base, file), path.join(dir, file), { recursive: true });
      const profile = JSON.parse(fs.readFileSync(path.join(base, 'build-profile.json5'), 'utf8'));
      const target = profile.modules[0].targets;
      profile.modules = [];
      const deps = {};
      const names = new Set();
      for (const mod of selected) {
        const name = nameOf(mod);
        if (names.has(name)) throw new Error('Duplicate native module ' + name);
        names.add(name);
        const src = mod.sourceModule?.root ?? path.join(path.dirname(mod.harPath), 'library');
        fs.cpSync(src, path.join(dir, name), {
          recursive: true,
          filter: (file) =>
            ![
              'oh_modules',
              'oh-package-lock.json5',
              '.hvigor',
              'build',
              '.cxx',
              'BuildProfile.ets',
            ].includes(path.basename(file)),
        });
        profile.modules.push({ name, srcPath: './' + name, targets: target });
        deps[mod.ohPackageName] = './' + name;
      }
      // A single exported local target can depend on the app's installed SDK archives.
      const toPosixRel = (target) => path.relative(dir, target).split(path.sep).join('/');
      const overrides = { ...deps, '@rnoh/react-native-openharmony': toPosixRel(runtime) };
      for (const mod of selected) {
        for (const key of Object.keys(mod.dependencies)) {
          const dependency = linked.find((candidate) => candidate.ohPackageName === key);
          if (!overrides[key] && dependency) {
            overrides[key] = toPosixRel(dependency.sourceModule?.root ?? dependency.harPath);
          }
        }
      }
      write(path.join(dir, 'build-profile.json5'), profile);
      write(path.join(dir, 'oh-package.json5'), {
        name: 'expo-har-build',
        version: '1.0.0',
        modelVersion: '5.0.0',
        dependencies: deps,
        overrides,
      });
      build(dir);
      for (const mod of selected) collect(mod, output(path.join(dir, nameOf(mod)), nameOf(mod)));
    } finally {
      if (!process.env.EXPO_KEEP_HAR_PROJECT) fs.rmSync(dir, { recursive: true, force: true });
    }
  }
  if (single) {
    const mod = modules.find((m) => m.packageName === requested);
    if (!mod) throw new Error('Module not found in application dependencies: ' + requested);
    if (args.includes('--clean-only')) {
      const dir = path.dirname(mod.harPath);
      if (fs.existsSync(path.join(dir, 'library/build')))
        run(dir, 'hvigorw', [
          '--mode',
          'module',
          '-p',
          'module=' + nameOf(mod) + '@default',
          '--no-daemon',
          'clean',
        ]);
      if (fs.existsSync(mod.harPath)) fs.unlinkSync(mod.harPath);
    } else standalone(mod);
  } else if (modules.length) {
    if (!args.includes('--prepare-only')) batch();
    for (const mod of modules) prepare(mod);
  } else throw new Error('No HarmonyOS modules resolved');
}
module.exports = { main, buildLibraries };
if (require.main === module) main();
