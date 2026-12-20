import {
  AndroidConfig,
  ConfigPlugin,
  WarningAggregator,
  createRunOncePlugin,
  withDangerousMod,
  withGradleProperties,
  withHarmonyPermissions,
  withPodfileProperties,
} from 'expo/config-plugins';
import fs from 'fs/promises';
import path from 'path';

const pkg = require('../../package.json');

const HARMONY_CMAKELISTS_REL_PATH = path.join('entry', 'src', 'main', 'cpp', 'CMakeLists.txt');
const HARMONY_PLUGIN_BLOCK_START = '# expo-sqlite-plugin-start';
const HARMONY_PLUGIN_BLOCK_END = '# expo-sqlite-plugin-end';
const FTS_DEFINITIONS = [
  'SQLITE_ENABLE_FTS3',
  'SQLITE_ENABLE_FTS3_PARENTHESIS',
  'SQLITE_ENABLE_FTS4',
  'SQLITE_ENABLE_FTS5',
];

export interface Props {
  customBuildFlags?: string;
  enableFTS?: boolean;
  useSQLCipher?: boolean;
  useLibSQL?: boolean;
  withSQLiteVecExtension?: boolean;
  android?: {
    customBuildFlags?: string;
    enableFTS?: boolean;
    useSQLCipher?: boolean;
    useLibSQL?: boolean;
    useSQLiteVec?: boolean;
    withSQLiteVecExtension?: boolean;
  };
  ios?: {
    customBuildFlags?: string;
    enableFTS?: boolean;
    useSQLCipher?: boolean;
    useLibSQL?: boolean;
    withSQLiteVecExtension?: boolean;
  };
  harmony?: {
    customBuildFlags?: string;
    enableFTS?: boolean;
    useSQLCipher?: boolean;
    useLibSQL?: boolean;
    withSQLiteVecExtension?: boolean;
  };
}

const withSQLite: ConfigPlugin<Props> = (config, props) => {
  config = withSQLiteAndroidProps(config, props);
  config = withSQLiteIOSProps(config, props);
  config = withSQLiteHarmonyProps(config, props);
  return config;
};

const withSQLiteAndroidProps: ConfigPlugin<Props> = (config, props) => {
  return withGradleProperties(config, (config) => {
    const customBuildFlags = props?.android?.customBuildFlags ?? props?.customBuildFlags;
    const enableFTS = props?.android?.enableFTS ?? props?.enableFTS;
    const useSQLCipher = props?.android?.useSQLCipher ?? props?.useSQLCipher;
    const useLibSQL = props?.android?.useLibSQL ?? props?.useLibSQL;
    const withSQLiteVecExtension =
      props?.android?.withSQLiteVecExtension ?? props?.withSQLiteVecExtension;

    config.modResults = updateAndroidBuildPropertyIfNeeded(
      config.modResults,
      'expo.sqlite.customBuildFlags',
      customBuildFlags
    );
    config.modResults = updateAndroidBuildPropertyIfNeeded(
      config.modResults,
      'expo.sqlite.enableFTS',
      enableFTS
    );
    config.modResults = updateAndroidBuildPropertyIfNeeded(
      config.modResults,
      'expo.sqlite.useSQLCipher',
      useSQLCipher
    );
    config.modResults = updateAndroidBuildPropertyIfNeeded(
      config.modResults,
      'expo.sqlite.useLibSQL',
      useLibSQL
    );
    config.modResults = updateAndroidBuildPropertyIfNeeded(
      config.modResults,
      'expo.sqlite.withSQLiteVecExtension',
      withSQLiteVecExtension
    );

    return config;
  });
};

const withSQLiteIOSProps: ConfigPlugin<Props> = (config, props) => {
  return withPodfileProperties(config, (config) => {
    const customBuildFlags = props?.ios?.customBuildFlags ?? props?.customBuildFlags;
    const enableFTS = props?.ios?.enableFTS ?? props?.enableFTS;
    const useSQLCipher = props?.ios?.useSQLCipher ?? props?.useSQLCipher;
    const useLibSQL = props?.ios?.useLibSQL ?? props?.useLibSQL;
    const withSQLiteVecExtension =
      props?.ios?.withSQLiteVecExtension ?? props?.withSQLiteVecExtension;

    config.modResults = updateIOSBuildPropertyIfNeeded(
      config.modResults,
      'expo.sqlite.customBuildFlags',
      customBuildFlags
    );
    config.modResults = updateIOSBuildPropertyIfNeeded(
      config.modResults,
      'expo.sqlite.enableFTS',
      enableFTS
    );
    config.modResults = updateIOSBuildPropertyIfNeeded(
      config.modResults,
      'expo.sqlite.useSQLCipher',
      useSQLCipher
    );
    config.modResults = updateIOSBuildPropertyIfNeeded(
      config.modResults,
      'expo.sqlite.useLibSQL',
      useLibSQL
    );
    config.modResults = updateIOSBuildPropertyIfNeeded(
      config.modResults,
      'expo.sqlite.withSQLiteVecExtension',
      withSQLiteVecExtension
    );

    return config;
  });
};

const withSQLiteHarmonyProps: ConfigPlugin<Props> = (config, props) => {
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
          'withSQLiteVecExtension is not supported on HarmonyOS (SQLITE_OMIT_LOAD_EXTENSION is enabled) and will be ignored.'
        );
      }

      if (enableFTS === undefined && customBuildFlags === undefined) {
        return modConfig;
      }

      const cmakePath = path.join(
        modConfig.modRequest.platformProjectRoot,
        HARMONY_CMAKELISTS_REL_PATH
      );
      let contents: string;
      try {
        contents = await fs.readFile(cmakePath, 'utf8');
      } catch (error: any) {
        if (error?.code === 'ENOENT') {
          return modConfig;
        }
        throw error;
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

export function applyHarmonySQLiteCMakeFlags(
  contents: string,
  options: { enableFTS?: boolean; customBuildFlags?: string }
): string {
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
    const tokens = match[2]!.trim().split(/\s+/).filter(Boolean);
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

function updateAndroidBuildPropertyIfNeeded(
  properties: AndroidConfig.Properties.PropertiesItem[],
  name: string,
  value: any
): AndroidConfig.Properties.PropertiesItem[] {
  if (value !== undefined) {
    return AndroidConfig.BuildProperties.updateAndroidBuildProperty(
      properties,
      name,
      String(value)
    );
  }
  return properties;
}

function updateIOSBuildPropertyIfNeeded(
  properties: Record<string, string>,
  name: string,
  value: any
): Record<string, string> {
  if (value !== undefined) {
    properties[name] = String(value);
    return properties;
  }
  return properties;
}

export default createRunOncePlugin(withSQLite, pkg.name, pkg.version);
