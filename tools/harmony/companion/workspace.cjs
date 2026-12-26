// Export an editable, portable source workspace. The receiving project needs
// Node, TypeScript, tar and its own native HARs, but no Expo fork or git history.
const fs = require('node:fs');
const path = require('node:path');
const { packCompanion, ensureNative } = require('./prepare.cjs');
const { definitions, input, validDirectory, validatePackage } = require('./modules.cjs');
const { copy, write } = require('./archive.cjs');
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

function readWorkspace(root) {
  const names = read(input(root, 'modules.json'));
  const modules = new Map();
  for (const [name, key] of Object.entries(names)) {
    if (!validDirectory(key)) throw Error('Invalid module key: ' + key);
    const dir = path.join(root, 'packages', key);
    const pkg = read(input(root, 'packages/' + key + '/package.json'));
    const h = pkg.harmony;
    validatePackage({ dir, pkg, h }, name);
    modules.set(name, { dir, pkg, h });
  }
  if (!modules.size) throw Error('Empty companion workspace');
  return modules;
}

function exportWorkspace(destination, inventory) {
  if (fs.existsSync(destination))
    throw Error('Choose an unused directory. Refusing to replace ' + destination);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  const stage = fs.mkdtempSync(path.join(path.dirname(destination), '.companion-'));
  try {
    const sources = definitions(inventory);
    const names = {};
    for (const [name, item] of sources) {
      if (name === 'expo') continue;
      const key = path
        .relative(path.resolve(__dirname, '../../../packages'), item.dir)
        .split(path.sep)
        .join('/');
      names[name] = key;
      ensureNative(item);
      // Keep the manifest verbatim. Only generated JS is replaced by its editable input.
      const dest = path.join(stage, 'packages', key);
      const { dir, pkg, h } = item;
      for (const file of ['package.json', ...pkg.files]) {
        if (/^(overlay|plugin)\/build\//.test(file)) continue;
        copy(path.join(dir, file), path.join(dest, file));
      }
      if (h.native)
        copy(path.join(dir, 'harmony/.npmignore'), path.join(dest, 'harmony/.npmignore'));
      for (const file of [...(h.helpers ?? []), ...(h.babelPlugin ? ['babel-plugin.ts'] : [])]) {
        const relative = 'plugin/src/' + file;
        copy(input(dir, relative), path.join(dest, relative));
      }
    }
    write(stage, 'modules.json', names);
    for (const file of [
      'workspace.cjs',
      'modules.cjs',
      'archive.cjs',
      'release-version.cjs',
      'prepare.cjs',
    ])
      copy(path.join(__dirname, file), path.join(stage, 'tools/harmony/companion', file));
    for(const file of ['sdk-names.cjs','build-library.cjs','spawn.cjs'])
      copy(path.resolve(__dirname,'../../../packages/@expo/cli/src/run/harmony',file),path.join(stage,'tools/harmony/companion',file));
    write(stage, 'package.json', {
      name: 'expo-harmony-companions',
      version: '1.0.0',
      private: true,
      scripts: { build: 'node tools/harmony/companion/workspace.cjs build dist' },
      devDependencies: {
        tar: require('tar/package.json').version,
        typescript: require('typescript/package.json').version,
      },
    });
    fs.writeFileSync(
      path.join(stage, '.gitignore'),
      'node_modules/\ndist/\n**/oh_modules/\n**/.hvigor/\n**/.deps/\n**/library/build/\n'
    );
    fs.writeFileSync(
      path.join(stage, 'README.md'),
      [
        '# Expo SDK 57 鸿蒙伴生包',
        '',
        '本目录可以独立构建。执行 npm install --ignore-scripts 和 npm run build。dist 中只包含伴生包和校验清单。',
        '',
        'packages 下每个模块使用自己的 package.json 管理版本和文件列表。修改 overlay/src 后重新构建即可。每次修改 ArkTS 后须先用 DevEco 重新编译对应的 release HAR，并更新 harmony/library.har。',
        '',
        '这里的版本号用于本地验收。发布前需分配新版本，配套更新 HAR 和入口清单。',
        '',
      ].join('\n')
    );
    readWorkspace(stage);
    fs.renameSync(stage, destination);
    return Object.keys(names).length;
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}

function buildWorkspace(workspace, output, names = []) {
  const defs = readWorkspace(workspace);
  const records = {};
  const modules = {};
  fs.mkdirSync(output, { recursive: true });
  for (const name of new Set(names.length ? names : defs.keys())) {
    const def = defs.get(name);
    if (!def) throw Error('Unknown companion: ' + name);
    const { spec, record } = packCompanion(def, output);
    records[spec.name] = record;
    modules[name] = { ...spec, archive: record.file, integrity: record.integrity };
  }
  write(output, 'registry.json', records);
  write(output, 'modules.json', modules);
  return records;
}

module.exports = { exportWorkspace, readWorkspace, buildWorkspace };
if (require.main === module) {
  const [cmd, out, ...names] = process.argv.slice(2);
  if (cmd === 'build' && out) {
    const records = buildWorkspace(path.resolve(__dirname, '../../..'), path.resolve(out), names);
    console.log('Built ' + Object.keys(records).length + ' companion packages in ' + out);
  } else if (cmd === 'export' && out) {
    console.log(
      'Exported ' +
        exportWorkspace(path.resolve(out), require('./pack.cjs').inventory()) +
        ' companion packages to ' +
        out
    );
  } else
    throw Error(
      'Usage: workspace.cjs export <new directory> OR workspace.cjs build <output> [module...]'
    );
}
