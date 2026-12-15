const fs = require('node:fs');
const path = require('node:path');

// The RNOH projects expose different CMake target, ArkTS and C++ names.
const packages = [
  ['worklets', 'worklets', 'ReanimatedWorkletPackage', true],
  ['reanimated', 'reanimated', 'ReanimatedPackage', true],
  ['gesture-handler', 'gesture_handler', 'GestureHandlerPackage', false],
  ['safe-area-context', 'safe_area', 'SafeAreaViewPackage', false],
  ['screens', 'screens', 'ScreensPackage', false],
];

module.exports = function linkRnoh(app, destination) {
  const { dependencies = {} } = JSON.parse(fs.readFileSync(path.join(app, 'package.json')));
  const entry = path.join(destination, 'entry');
  const modules = {};
  const imports = ["import { RNPackage, RNPackageContext } from '@rnoh/react-native-openharmony';"];
  const adapters = [];
  const includes = [];
  const cmake = ['set(RNOH_CPP_DIR "${RNOH}")', 'set(OH_MODULES "${OH_MODULES_DIR}")'];
  const factories = [];
  for (const [suffix, library, cls, named] of packages) {
    const dep = '@react-native-ohos/react-native-' + suffix;
    if (!dependencies[dep]) continue;
    const root = path.dirname(require.resolve(dep + '/package.json', { paths: [app] }));
    const har = path.join(root, 'harmony', library + '.har');
    fs.accessSync(har);
    modules[dep] = har;
    factories.push(cls);
    if (suffix === 'screens') {
      imports.push("import { ComponentBuilderContext } from '@rnoh/react-native-openharmony';");
      imports.push(
        "import { componentBuilder as screensBuilder } from '@react-native-ohos/react-native-screens';"
      );
      adapters.push(`
class ExpoScreensPackage extends ScreensPackage {
  public override createWrappedCustomRNComponentBuilderByComponentNameMap(): Map<string, WrappedBuilder<[ComponentBuilderContext]>> {
    const builders = super.createWrappedCustomRNComponentBuilderByComponentNameMap();
    // Screens 4.9.1 implements the content slot but leaves it out of the package map.
    if (!builders.has('RNSScreenContentWrapper')) {
      builders.set('RNSScreenContentWrapper', wrapBuilder(screensBuilder));
    }
    return builders;
  }
}
`);
    }
    imports.push('import ' + (named ? '{ ' + cls + ' }' : cls) + " from '" + dep + "';");
    includes.push('#include "' + cls + '.h"');
    const src = '${OH_MODULES_DIR}/' + dep + '/src/main/cpp';
    cmake.push(
      'add_subdirectory("' + src + '" ' + library + ')',
      'target_link_libraries(rnoh_app PUBLIC rnoh_' + library + ')',
      'target_include_directories(rnoh_app PRIVATE "' + src + '")'
    );
  }
  const cpp = path.join(entry, 'src/main/cpp');
  const provider = path.join(cpp, 'PackageProvider.cpp');
  fs.writeFileSync(
    provider,
    includes.join('\n') +
      '\n' +
      fs
        .readFileSync(provider, 'utf8')
        .replace(
          'return {std::make_shared<ExpoPackage>(ctx)};',
          'return {' +
            ['ExpoPackage', ...factories]
              .map((cls) => 'std::make_shared<' + cls + '>(ctx)')
              .join(', ') +
            '};'
        )
  );
  fs.writeFileSync(path.join(cpp, 'Extras.cmake'), cmake.join('\n') + '\n');
  fs.writeFileSync(
    path.join(entry, 'src/main/ets/Extras.ets'),
    imports.join('\n') +
      adapters.join('\n') +
      '\nexport function extraPackages(ctx: RNPackageContext): RNPackage[] {\n  return [' +
      factories
        .map((cls) => 'new ' + (cls === 'ScreensPackage' ? 'ExpoScreensPackage' : cls) + '(ctx)')
        .join(', ') +
      '];\n}\n'
  );
  return modules;
};
