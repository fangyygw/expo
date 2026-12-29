'use strict';
const {
  createRunOncePlugin,
  withDangerousMod,
  withHarmonyPermissions,
  WarningAggregator,
} = require('expo/config-plugins');
const pkg = require('./package.json');
const fs = require('node:fs/promises');
const path = require('node:path');
const HARMONY_CMAKELISTS_REL_PATH = path.join('entry', 'src', 'main', 'cpp', 'CMakeLists.txt');
const HARMONY_PLUGIN_BLOCK_START = '# expo-sqlite-plugin-start';
const HARMONY_PLUGIN_BLOCK_END = '# expo-sqlite-plugin-end';
const FTS_DEFINITIONS = [
  'SQLITE_ENABLE_FTS3',
  'SQLITE_ENABLE_FTS3_PARENTHESIS',
  'SQLITE_ENABLE_FTS4',
  'SQLITE_ENABLE_FTS5',
];
const withSQLiteHarmonyProps = (config, props) => {
  const customBuildFlags = props?.harmony?.customBuildFlags ?? props?.customBuildFlags;
  const enableFTS = props?.harmony?.enableFTS ?? props?.enableFTS;
  const useSQLCipher = props?.harmony?.useSQLCipher ?? props?.useSQLCipher;
  const useLibSQL = props?.harmony?.useLibSQL ?? props?.useLibSQL;
  const withSQLiteVecExtension =
    props?.harmony?.withSQLiteVecExtension ?? props?.withSQLiteVecExtension;
  if (useLibSQL) {
    config = withHarmonyPermissions(config, ['ohos.permission.INTERNET']);
  }
  return withDangerousMod(config, [
    'harmony',
    async (modConfig) => {
      if (useSQLCipher) {
        WarningAggregator.addWarningForPlatform(
          'harmony',
          'expo-sqlite',
          'useSQLCipher is not supported on HarmonyOS yet and will be ignored.'
        );
      }
      if (withSQLiteVecExtension) {
        WarningAggregator.addWarningForPlatform(
          'harmony',
          'expo-sqlite',
          'withSQLiteVecExtension is not bundled for HarmonyOS yet and will be ignored. Custom HarmonyOS SQLite extensions can still be loaded via loadExtensionAsync / loadExtensionSync.'
        );
      }
      const cmakePath = path.join(
        modConfig.modRequest.platformProjectRoot,
        HARMONY_CMAKELISTS_REL_PATH
      );
      let contents;
      try {
        contents = await fs.readFile(cmakePath, 'utf8');
      } catch (error) {
        if (error?.code === 'ENOENT') {
          return modConfig;
        }
        throw error;
      }
      if (
        enableFTS === undefined &&
        customBuildFlags === undefined &&
        !contents.includes(HARMONY_PLUGIN_BLOCK_START)
      ) {
        return modConfig;
      }
      const updated = applyHarmonySQLiteCMakeFlags(contents, {
        enableFTS,
        customBuildFlags,
      });
      if (updated !== contents) {
        await fs.writeFile(cmakePath, updated, 'utf8');
      }
      return modConfig;
    },
  ]);
};
function applyHarmonySQLiteCMakeFlags(contents, options) {
  const blockPattern = new RegExp(
    `\\n?${HARMONY_PLUGIN_BLOCK_START}[\\s\\S]*?${HARMONY_PLUGIN_BLOCK_END}\\n?`,
    'g'
  );
  let next = contents.replace(blockPattern, '\n');
  const defPattern = /(target_compile_definitions\(\s*expo_sqlite_engine\s+PUBLIC\s+)([^)]+)(\))/;
  const match = next.match(defPattern);
  if (!match) {
    return next;
  }
  if (options.enableFTS !== undefined) {
    const tokens = match[2].trim().split(/\s+/).filter(Boolean);
    const filtered = tokens.filter(
      (token) => !FTS_DEFINITIONS.some((fts) => token === fts || token.startsWith(`${fts}=`))
    );
    if (options.enableFTS) {
      filtered.push('SQLITE_ENABLE_FTS4', 'SQLITE_ENABLE_FTS3_PARENTHESIS', 'SQLITE_ENABLE_FTS5');
    }
    next = next.replace(defPattern, `$1${filtered.join(' ')}$3`);
  }
  const rawFlags = options.customBuildFlags?.trim();
  if (rawFlags) {
    const flags = rawFlags.split(/\s+/).filter(Boolean);
    for (const flag of flags) {
      if (!/^-[A-Za-z0-9_=.+-]+$/.test(flag)) {
        throw new Error(`Invalid expo-sqlite customBuildFlags token for HarmonyOS: "${flag}"`);
      }
    }
    const block = [
      HARMONY_PLUGIN_BLOCK_START,
      `target_compile_options(expo_sqlite_engine PRIVATE ${flags.join(' ')})`,
      HARMONY_PLUGIN_BLOCK_END,
    ].join('\n');
    next = next.replace(defPattern, (full) => `${full}\n${block}`);
  }
  return next;
}
function withHarmony(config, props) {
  return withSQLiteHarmonyProps(config, props);
}
module.exports = createRunOncePlugin(withHarmony, pkg.name, pkg.version);
module.exports.applyHarmonySQLiteCMakeFlags = applyHarmonySQLiteCMakeFlags;
