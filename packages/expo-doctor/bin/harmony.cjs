#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const { inspect } = require(
  fs.existsSync(path.resolve(__dirname, '../../expo-env-info/bin/harmony.cjs'))
    ? '../../expo-env-info/bin/harmony.cjs'
    : 'expo-env-info/bin/harmony.cjs'
);
function diagnose(info) {
  const errors = [];
  if (!info.sdk) errors.push('Set DEVECO_SDK_HOME to the installed HarmonyOS SDK');
  for (const [name, version] of Object.entries(info.tools))
    if (!version) errors.push('Cannot run ' + name + ' from PATH');
  for (const [name, pkg] of Object.entries(info.packages)) {
    if (!pkg) {
      // Companion-mode projects provision @react-native-oh/react-native-harmony inside .expo/node_modules
      // on first `expo start` / `expo prebuild -p harmony` / `expo install --fix`.
      if (name === '@react-native-oh/react-native-harmony' && info.companionMode) continue;
      errors.push('Missing package ' + name);
    } else if (
      (name === 'expo' ||
        (name === 'expo-modules-core' &&
          !(pkg.name === name && /^57\.\d+\.\d+$/.test(pkg.version)))) &&
      (!pkg.name.endsWith('/' + name) || !/^57\.\d+\.\d+-oh\.\d+$/.test(pkg.version))
    )
      errors.push('Expected an SDK 57 HarmonyOS alias for ' + name);
    else if (name.includes('react-native') && !/^0\.86\./.test(pkg.version))
      errors.push('Expected React Native / RNOH 0.86.x for ' + name);
  }
  return errors;
}
async function diagnoseProject(projectRoot = process.cwd()) {
  const root = path.resolve(projectRoot);
  const errors = diagnose(inspect(root));
  try {
    const expo = require.resolve('expo/package.json', { paths: [root] });
    const sdk = require(expo);
    if (sdk.harmony?.alias !== 'expo') return errors;
    // Use the same validator as expo install --check, including file: SDKs and exclusions.
    const cli = require.resolve('@expo/cli/package.json', { paths: [path.dirname(expo)] });
    const { getVersionedDependenciesAsync } = require(
      path.join(path.dirname(cli), 'build/src/start/doctor/dependencies/validateDependenciesVersions')
    );
    const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
    const mismatches = await getVersionedDependenciesAsync(root, { sdkVersion: sdk.version }, pkg);
    for (const dep of mismatches) {
      errors.push(
        dep.packageName + '@' + dep.actualVersion + ' expected ' + dep.expectedVersionOrRange
      );
    }
    if (mismatches.length) errors.push('Run expo install --fix to align HarmonyOS dependencies.');
  } catch {
    // Dependency validation is best-effort when expo/@expo/cli is missing (already reported above).
  }
  return errors;
}
module.exports = { diagnose, diagnoseProject };
if (require.main === module) {
  const args = process.argv.slice(2).filter((a) => a !== '--harmony');
  if (args.includes('--help') || args.includes('-h')) {
    console.log('expo-doctor --harmony [project]');
  } else if (args.includes('--version') || args.includes('-v') || args.includes('-V')) {
    console.log(require('../package.json').version);
  } else
    diagnoseProject(args[0])
      .then((errors) => {
        if (errors.length) {
          console.error(errors.join('\n'));
          process.exitCode = 1;
        } else console.log('HarmonyOS SDK, host commands and project dependencies detected.');
      })
      .catch((error) => {
        console.error(error.message);
        process.exitCode = 1;
      });
}
