#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const cli = require('../package.json');

function templateRoot(dir, pkg) {
  if (
    pkg.name !== cli.harmony.template ||
    pkg.harmony?.alias !== 'expo-module-template' ||
    !/^57\.\d+\.\d+-oh\.[1-9]\d*$/.test(pkg.version)
  )
    throw new Error('Expected the SDK 57 Harmony template ' + cli.harmony.template);
  const template = path.join(dir, 'harmony');
  for (const file of [
    'build-profile.json5',
    'npmignore',
    'library/oh-package.json5',
    'library/src/main/ets/ExampleModule.ets',
  ]) {
    if (!fs.existsSync(path.join(template, file)))
      throw new Error('Incomplete Harmony module template: ' + file);
  }
  return template;
}

function resolveTemplate() {
  // Only a source checkout has the build script. Published CLIs always use
  // their own snapshot, never a similarly named package in node_modules.
  const workspace = fs.existsSync(path.join(__dirname, '../scripts/prepare-template.cjs'));
  const dir = path.resolve(
    __dirname,
    workspace ? '../../expo-module-template' : '../build/harmony-template'
  );
  const file = path.join(dir, workspace ? 'package.json' : 'template.json');
  if (!fs.existsSync(file)) throw new Error('Missing bundled template ' + cli.harmony.template);
  return templateRoot(dir, JSON.parse(fs.readFileSync(file, 'utf8')));
}

function createModule(app, name, local = true) {
  if (
    typeof name !== 'string' ||
    name.length < 2 ||
    !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(name || '')
  )
    throw new Error('Expected a lowercase module name, e.g. my-sensor');
  const className =
    name
      .split('-')
      .map((part) => part[0].toUpperCase() + part.slice(1))
      .join('') + 'Module';
  const nativeName = name.replaceAll('-', '_');
  const base = path.resolve(app, local ? 'modules' : '.');
  if (fs.lstatSync(base, { throwIfNoEntry: false })?.isSymbolicLink())
    throw new Error('Refusing a symlinked modules directory');
  const out = path.join(base, name);
  const template = resolveTemplate();
  let core;
  try {
    core = require(require.resolve('expo-modules-core/package.json', { paths: [app] }));
  } catch (error) {
    if (local) throw new Error('Install the HarmonyOS Expo SDK in this app first');
  }
  if (core && core.name !== '@expo-rnoh/expo-modules-core' && local)
    throw new Error('Expected HarmonyOS expo-modules-core');
  fs.mkdirSync(base, { recursive: true });
  fs.mkdirSync(out);
  const write = (file, obj) =>
    fs.writeFileSync(path.join(out, file), JSON.stringify(obj, null, 2) + '\n');
  const read = (file) => JSON.parse(fs.readFileSync(path.join(out, file), 'utf8'));
  try {
    fs.cpSync(template, path.join(out, 'harmony'), {
      recursive: true,
      filter: (f) =>
        ![
          'build',
          'oh_modules',
          '.deps',
          '.hvigor',
          '.cxx',
          'library.har',
          'oh-package-lock.json5',
        ].includes(path.basename(f)),
    });
    // npm strips files named .npmignore when it packs the initializer itself.
    fs.renameSync(path.join(out, 'harmony/npmignore'), path.join(out, 'harmony/.npmignore'));
    const profile = read('harmony/build-profile.json5');
    profile.modules[0].name = nativeName;
    write('harmony/build-profile.json5', profile);
    const manifest = read('harmony/library/src/main/module.json5');
    manifest.module.name = nativeName;
    write('harmony/library/src/main/module.json5', manifest);
    const project = read('harmony/oh-package.json5');
    project.name = '@local-internal/' + name;
    project.dependencies = { ['@local/' + name]: './library' };
    write('harmony/oh-package.json5', project);
    const library = read('harmony/library/oh-package.json5');
    library.name = '@local/' + name;
    if (core?.name === '@expo-rnoh/expo-modules-core')
      library.dependencies[core.name] = core.version;
    write('harmony/library/oh-package.json5', library);
    for (const file of ['Index.ets', 'src/main/ets/ExampleModule.ets']) {
      const source = path.join(out, 'harmony/library', file);
      fs.writeFileSync(
        source,
        fs.readFileSync(source, 'utf8').replaceAll('ExampleModule', className)
      );
      if (className !== 'ExampleModule' && file.includes('ExampleModule'))
        fs.renameSync(
          source,
          path.join(out, 'harmony/library', file.replace('ExampleModule', className))
        );
    }
    write('package.json', {
      name,
      version: library.version,
      main: 'index.js',
      types: 'index.d.ts',
      scripts: { 'build:harmony': (local ? 'cd ../.. && ' : '') + 'expo build:harmony --module ' + name },
      peerDependencies: {
        'expo-modules-core': library.dependencies['@expo-rnoh/expo-modules-core'],
      },
      ...(!local && {
        devDependencies: {
          'expo-modules-core':
            'npm:@expo-rnoh/expo-modules-core@' +
            library.dependencies['@expo-rnoh/expo-modules-core'],
        },
      }),
    });
    write('expo-module.config.json', { platforms: ['harmony'], harmony: { modules: [className] } });
    fs.writeFileSync(
      path.join(out, 'index.js'),
      `const { requireNativeModule } = require('expo-modules-core');\nmodule.exports = requireNativeModule('${className}');\n`
    );
    fs.writeFileSync(
      path.join(out, 'index.d.ts'),
      'export declare function helloAsync(): Promise<string>;\n'
    );
    fs.writeFileSync(
      path.join(out, '.gitignore'),
      'harmony/.deps/\nharmony/.hvigor/\noh_modules/\nbuild/\n*.har\n'
    );
    return out;
  } catch (error) {
    fs.rmSync(out, { recursive: true, force: true });
    throw error;
  }
}
async function main(args) {
  if (args.includes('--version') || args.includes('-v')) return console.log(cli.version);
  if (args.includes('--help') || args.includes('-h'))
    return console.log(
      'npx ' +
        cli.name +
        ' [name] [--local | --standalone]\nDefault: standalone HarmonyOS module. Use --local inside an Expo application.'
    );
  const names = args.filter((arg) => !['--harmony', '--local', '--standalone'].includes(arg));
  if (names.length > 1 || (args.includes('--local') && args.includes('--standalone')))
    throw new Error('Specify one module name and one mode');
  let name = names[0];
  if (!name && process.stdin.isTTY) {
    const prompt = require('node:readline/promises').createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    try {
      name = (await prompt.question('Module name: ')).trim();
    } finally {
      prompt.close();
    }
  }
  console.log(createModule(process.cwd(), name, args.includes('--local')));
}
module.exports = { createModule, main, templateRoot };
if (require.main === module)
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
