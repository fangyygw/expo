// npm pack and the SDK assembler must produce the same self-contained initializer.
const fs = require('node:fs');
const path = require('node:path');
const { templateRoot } = require('../bin/harmony.cjs');
const source = path.resolve(__dirname, '../../expo-module-template');

function prepareTemplate(dest) {
  const pkg = JSON.parse(fs.readFileSync(path.join(source, 'package.json'), 'utf8'));
  const template = templateRoot(source, pkg);
  fs.rmSync(dest, { recursive: true, force: true });
  fs.mkdirSync(dest, { recursive: true });
  fs.writeFileSync(
    path.join(dest, 'template.json'),
    JSON.stringify({ name: pkg.name, version: pkg.version, harmony: pkg.harmony }, null, 2) + '\n'
  );
  fs.cpSync(template, path.join(dest, 'harmony'), {
    recursive: true,
    filter: (file) =>
      !fs.lstatSync(file).isSymbolicLink() &&
      ![
        '.hvigor',
        '.idea',
        '.deps',
        '.cxx',
        'build',
        'node_modules',
        'oh_modules',
        'signing',
        'local.properties',
        'oh-package-lock.json5',
        '.DS_Store',
      ].includes(path.basename(file)) &&
      !/\.(har|hap|p12|p7b|jks|cer|keystore|log)$/.test(file),
  });
}

if (require.main === module) prepareTemplate(path.resolve(__dirname, '../build/harmony-template'));
module.exports = { prepareTemplate };
