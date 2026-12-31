// Pack the SDK 57 renderer inputs together with the CLI, including the snippets
// used by add-platform-support. No upstream npm template lookup is required.
const fs = require('node:fs');
const path = require('node:path');
const source = path.resolve(__dirname, '../../expo-module-template');
const {
  npmScope,
  registryAliases,
  companionVersions,
} = require('../../../tools/harmony/bundled-versions.cjs');
const { prepareTemplatePackage } = require('../../../tools/harmony/templates.cjs');
const cli = require('../package.json');
const coreOhPackage = path.resolve(
  __dirname,
  '../../expo-modules-core/harmony/library/oh-package.json5'
);

function prepareTemplate(dest) {
  const scope = process.env.EXPO_HARMONY_NPM_SCOPE || npmScope;
  const pkg = JSON.parse(fs.readFileSync(path.join(source, 'package.json'), 'utf8'));
  if (pkg.name !== cli.harmony.template || pkg.harmony?.alias !== 'expo-module-template')
    throw new Error('Unexpected module template ' + pkg.name);
  const coreOh = JSON.parse(fs.readFileSync(coreOhPackage, 'utf8'));
  fs.rmSync(dest, { recursive: true, force: true });
  fs.mkdirSync(dest, { recursive: true });
  for (const name of [
    'android',
    'ios',
    'harmony',
    'src',
    'internal',
    'example',
    'snippets',
    '$.gitignore',
    '$.npmignore',
    '$.prettierrc',
    '$CHANGELOG.md',
    '$package.json',
    'expo-module.config.json',
    'tsconfig.json',
    'babel.config.js',
    'eslint.config.cjs',
    'README.md',
  ]) {
    fs.cpSync(path.join(source, name), path.join(dest, name), {
      recursive: true,
      filter: (file) =>
        !fs.lstatSync(file).isSymbolicLink() &&
        ![
          '.hvigor',
          '.idea',
          '.deps',
          '.gradle',
          '.cxx',
          'build',
          'node_modules',
          'oh_modules',
          'signing',
          'local.properties',
          'oh-package-lock.json5',
          'BuildProfile.ets',
          '.DS_Store',
          '.gitignore',
        ].includes(path.basename(file)) &&
        !/\.(har|hap|p12|p7b|jks|cer|keystore|log)$/.test(file),
    });
  }
  const starter = path.join(dest, 'starter');
  const app = prepareTemplatePackage(starter, 'blank-typescript', scope);
  fs.unlinkSync(path.join(starter, 'package.json'));
  fs.writeFileSync(
    path.join(dest, 'template.json'),
    JSON.stringify(
      {
        name: pkg.name,
        version: pkg.version,
        harmony: pkg.harmony,
        coreVersion: coreOh.version,
        rnohVersion: coreOh.dependencies?.['@rnoh/react-native-openharmony'],
        app,
        aliases: { ...registryAliases(scope), ...companionVersions(scope) },
      },
      null,
      2
    ) + '\n'
  );
}
if (require.main === module) prepareTemplate(path.resolve(__dirname, '../build/harmony-template'));
module.exports = { prepareTemplate };
