import spawnAsync from '@expo/spawn-async';
import chalk from 'chalk';
import { Command, Option } from 'commander';
import fs from 'node:fs';
import path from 'node:path';
import prompts from 'prompts';
import validateNpmPackage from 'validate-npm-package-name';

import { addPlatformSupport } from './addPlatformSupport';
import { ensureSafeModuleName } from './appleFrameworks';
import { createExampleApp } from './createExampleApp';
import { ALL_FEATURES, filterFeaturesByPlatforms, resolveFeatures } from './features';
import { bundledTemplate, prepareModulePackage } from './harmony';
import {
  PACKAGE_MANAGERS,
  installDependencies,
  formatRunCommand,
  runPackageManager,
  type PackageManagerName,
} from './packageManager';
import { checkLocalSdk, findExpoProject, resolveModuleMode } from './project';
import {
  ALL_PLATFORMS,
  NATIVE_PLATFORMS,
  getFeaturesPrompt,
  getLocalFolderNamePrompt,
  getPackageManagerPrompt,
  getLocalSubstitutionDataPrompts,
  getPlatformPrompt,
  getSlugPrompt,
  getSubstitutionDataPrompts,
  type Platform,
} from './prompts';
import { copyFileSnippets } from './snippets';
import {
  buildAugmentedData,
  copyTemplateFiles,
  handleSuffix,
  slugToAndroidPackage,
} from './templateUtils';
import type { CommandOptions, Feature, LocalSubstitutionData, SubstitutionData } from './types';
import { buildDefaultsWarning } from './utils/defaults';
import { isInteractive } from './utils/env';
import { findGitHubEmail, findMyName } from './utils/git';
import { guessRepoUrl } from './utils/github';
import { newStep } from './utils/ora';

const debug = require('debug')('create-expo-module:main') as typeof console.log;
const packageJson = require('../package.json');

// `yarn run` may change the current working dir, then we should use `INIT_CWD` env.
const CWD = process.env.INIT_CWD || process.cwd();

// Url to the documentation on Expo Modules
const DOCS_URL = 'https://docs.expo.dev/modules';

/**
 * Converts a slug to a native module name (PascalCase).
 */
function slugToModuleName(slug: string): string {
  return slug
    .replace(/^@/, '')
    .replace(/^./, (match) => match.toUpperCase())
    .replace(/\W+(\w)/g, (_, p1) => p1.toUpperCase());
}

/**
 * Resolves the target directory for a new local module given the project's `package.json` path.
 * Respects `expo.autolinking.nativeModulesDir` when present; falls back to `modules/`.
 * @internal Exported for testing.
 */
export function resolveLocalModuleDir(packageJsonPath: string, targetOrSlug: string): string {
  let packageJson: any = {};
  try {
    const fileContent = fs.readFileSync(packageJsonPath, 'utf8');
    packageJson = JSON.parse(fileContent);
  } catch {
    console.log(
      chalk.yellow(
        `⚠️ Could not parse package.json at ${packageJsonPath}. Using the \`modules\` directory in the root of the project as the module location.`
      )
    );
  }

  const { expo } = packageJson;
  const projectRoot = path.dirname(packageJsonPath);
  const nativeModulesDir = expo?.autolinking?.nativeModulesDir;

  if (nativeModulesDir) {
    const nativeRoot = path.resolve(projectRoot, nativeModulesDir);
    if (
      fs.existsSync(path.join(nativeRoot, 'expo-module.config.json')) &&
      expo.autolinking.searchPaths?.includes('./modules')
    ) {
      return path.join(projectRoot, 'modules', targetOrSlug);
    }
    return path.resolve(projectRoot, nativeModulesDir, targetOrSlug);
  }

  return path.join(projectRoot, 'modules', targetOrSlug);
}

/**
 * Reads `app.json` from the nearest project root (found by walking up from CWD)
 * and returns the `expo.platforms` list mapped to module platform names (`ios` → `apple`).
 * Returns `null` when `app.json` is absent or has no `expo.platforms` field.
 */
async function getLocalAppJsonPlatforms(root: string): Promise<Platform[] | null> {
  const appJsonPath = path.resolve(root, 'app.json');
  if (!fs.existsSync(appJsonPath)) {
    return null;
  }
  try {
    const content = await fs.promises.readFile(appJsonPath, 'utf8');
    const appJson = JSON.parse(content);
    const raw: string[] | undefined = appJson?.expo?.platforms;
    if (!Array.isArray(raw) || raw.length === 0) {
      return null;
    }
    // app.json uses 'ios', expo-module.config.json uses 'apple'
    const platformMap: Record<string, string> = {
      ios: 'apple',
      android: 'android',
      harmony: 'harmony',
      web: 'web',
    };
    const mapped = raw
      .map((p) => platformMap[p] ?? p)
      .filter((p): p is Platform => (ALL_PLATFORMS as readonly string[]).includes(p));
    return mapped.length > 0 ? mapped : null;
  } catch {
    debug('Failed to read or parse app.json for platform defaults');
    return null;
  }
}

/**
 * Determines the target platforms for the module.
 *
 * Priority:
 *   1. `--platform` CLI flag
 *   2. Non-interactive mode → all platforms
 *   3. Interactive + local module → pre-select from app.json, then prompt
 *   4. Interactive + non-local → prompt with all platforms pre-selected
 */
async function resolvePlatformsAsync(
  host: string | null,
  interactive: boolean,
  options: CommandOptions
): Promise<Platform[]> {
  if (options.platform && options.platform.length > 0) {
    options.platform = options.platform.map((value) => (String(value) === 'ios' ? 'apple' : value));
    const valid = options.platform.filter((p): p is Platform =>
      (ALL_PLATFORMS as readonly string[]).includes(p)
    );
    const invalid = options.platform.filter(
      (p) => !(ALL_PLATFORMS as readonly string[]).includes(p)
    );
    if (invalid.length > 0) {
      console.warn(
        chalk.yellow(
          `⚠️  Unknown platform(s) ignored: ${invalid.join(', ')}. Valid values: ${ALL_PLATFORMS.join(', ')}`
        )
      );
    }
    if (valid.length === 0) {
      console.warn(chalk.yellow(`⚠️  No valid platforms specified. Defaulting to all platforms.`));
      return [...ALL_PLATFORMS];
    }
    return [...new Set(valid)];
  }

  if (!interactive) {
    return [...ALL_PLATFORMS];
  }

  const appJsonPlatforms = host ? await getLocalAppJsonPlatforms(host) : null;
  const preSelected = [...new Set([...NATIVE_PLATFORMS, ...(appJsonPlatforms ?? ALL_PLATFORMS)])];

  if (appJsonPlatforms) {
    debug(`Using app.json platforms as defaults: ${appJsonPlatforms.join(', ')}`);
  }

  const { platforms } = await prompts(getPlatformPrompt(preSelected), {
    onCancel: () => process.exit(0),
  });

  return platforms as Platform[];
}

export { resolveFeatures };

function warnIfViewAutoIncluded(rawFeatures: Feature[]): void {
  if (rawFeatures.includes('ViewEvent') && !rawFeatures.includes('View')) {
    console.log(chalk.yellow('⚠️  ViewEvent requires View — adding View automatically.'));
  }
}

/**
 * Priority: --full-example flag → --features all → --features flag → interactive prompt → empty.
 */
async function resolveFeaturesAsync(
  interactive: boolean,
  options: CommandOptions
): Promise<Feature[]> {
  if (options.fullExample) {
    return resolveFeatures([], true);
  }

  if (options.features && options.features.length > 0) {
    if (options.features.includes('all' as Feature)) {
      return resolveFeatures([], true);
    }
    const rawFeatures = options.features;
    warnIfViewAutoIncluded(rawFeatures);
    return resolveFeatures(rawFeatures);
  }

  if (!interactive) {
    return [];
  }

  const { features } = await prompts(getFeaturesPrompt(), {
    onCancel: () => process.exit(0),
  });
  const rawFeatures: Feature[] = features ?? [];
  warnIfViewAutoIncluded(rawFeatures);
  return resolveFeatures(rawFeatures);
}

/**
 * Returns a safe, capitalized module name and logs a warning if it was renamed
 * to avoid conflicting with an Apple framework.
 */
function resolveModuleName(rawName: string): string {
  const { name: safeName, wasRenamed } = ensureSafeModuleName(rawName);
  const name = safeName.charAt(0).toUpperCase() + safeName.slice(1);
  if (wasRenamed) {
    console.log();
    console.log(
      chalk.yellow(
        `⚠️  Module name "${rawName}" conflicts with an Apple framework. Renamed to "${name}" to avoid build errors.`
      )
    );
  }
  return name;
}

/**
 * The main function of the command.
 *
 * @param target Path to the directory where to create the module. Defaults to current working dir.
 * @param options An options object for `commander`.
 */
async function main(target: string | undefined, options: CommandOptions) {
  const interactive = isInteractive() && !options.yes;
  const host = findExpoProject(CWD);
  options.local = await resolveModuleMode(host, options, interactive);
  if (options.local) checkLocalSdk(host, options.ignoreCompatibilityCheck);
  const packagePath = options.source ? path.resolve(CWD, options.source) : bundledTemplate();
  const slug = await askForPackageSlugAsync(target, options.local, options);
  if (!validateNpmPackage(slug).validForNewPackages)
    throw new Error('Invalid npm package name: ' + slug);
  const localBase = options.local
    ? resolveLocalModuleDir(path.join(host!, 'package.json'), '.')
    : null;
  const targetDir = path.resolve(localBase ?? CWD, target || slug);
  if (localBase) {
    if (!targetDir.startsWith(localBase + path.sep)) {
      throw new Error('Local module must be inside the configured nativeModulesDir.');
    }
    for (
      let dir = targetDir;
      dir.startsWith(localBase + path.sep) || dir === localBase;
      dir = path.dirname(dir)
    ) {
      if (fs.lstatSync(dir, { throwIfNoEntry: false })?.isSymbolicLink()) {
        throw new Error('Cannot create a local module through a symbolic link: ' + dir);
      }
    }
  }
  const relativePath = path.relative(CWD, targetDir);
  const existing = fs.lstatSync(targetDir, { throwIfNoEntry: false });
  if (existing && (!existing.isDirectory() || fs.readdirSync(targetDir).length)) {
    throw new Error('Target directory already exists and is not empty: ' + targetDir);
  }
  options.target = targetDir;
  const data = await askForSubstitutionDataAsync(
    slug,
    options.local,
    options,
    options.local ? host : null
  );
  if (
    !/^[A-Za-z][A-Za-z0-9_]*$/.test(data.project.name) ||
    !/^[a-zA-Z][\w]*(?:\.[a-zA-Z][\w]*)+$/.test(data.project.package)
  ) {
    throw new Error('Invalid native module name or Android package.');
  }
  if (
    data.type === 'standalone' &&
    !/^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/.test(data.project.version)
  ) {
    throw new Error('Invalid module version.');
  }
  const packageManager = await resolvePackageManagerAsync(interactive, options.local, options);
  await fs.promises.mkdir(targetDir, { recursive: true });
  // Start writing only after all interactive questions have completed.
  console.log();

  const { inWorkspace } = await newStep('Creating the module from template files', async (step) => {
    await createModuleFromTemplate(packagePath, targetDir, data);
    const result = prepareModulePackage(targetDir, data, packageManager, options.barrel);
    if (!options.example)
      await fs.promises.rm(path.join(targetDir, 'example'), { recursive: true, force: true });
    step.succeed('Created the module from template files');
    return result;
  });
  if (options.local && options.barrel) {
    await newStep('Generating barrel file', async (step) => {
      await generateBarrelFileAsync(targetDir, data as LocalSubstitutionData);
      step.succeed('Generated barrel file (index.ts)');
    });
  } else if (!options.local && options.barrel) {
    console.warn(
      chalk.yellow(
        'Warning: The --barrel flag only applies to local modules (--local). It will be ignored.'
      )
    );
  }
  if (!options.local && options.install !== false) {
    await newStep('Installing module dependencies', async (step) => {
      const scope = inWorkspace ? ['--filter', '.'] : [];
      await installDependencies(packageManager, targetDir, ...scope);
      step.succeed('Installed module dependencies');
    });
    await newStep('Compiling TypeScript files', async (step) => {
      await runPackageManager(packageManager, ['run', 'build'], {
        cwd: targetDir,
        stdio: 'inherit',
        env: { ...process.env, EXPO_NONINTERACTIVE: '1' },
      });
      step.succeed('Compiled TypeScript files');
    });
  }

  if (!options.local && data.type !== 'local') {
    if (!options.withReadme) {
      await fs.promises.rm(path.join(targetDir, 'README.md'), { force: true });
    }
    if (!options.withChangelog) {
      await fs.promises.rm(path.join(targetDir, 'CHANGELOG.md'), { force: true });
    }
    if (options.example) {
      // Create "example" folder
      await createExampleApp(data, targetDir, packageManager, options.install !== false);
    }

    if (options.git !== false)
      await newStep('Creating an empty Git repository', async (step) => {
        try {
          const result = await createGitRepositoryAsync(targetDir);
          if (result) {
            step.succeed('Created an empty Git repository');
          } else if (result === null) {
            step.succeed(
              'Skipped creating an empty Git repository, already within a Git repository'
            );
          } else if (result === false) {
            step.warn(
              'Could not create an empty Git repository, see debug logs with EXPO_DEBUG=true'
            );
          }
        } catch (error: any) {
          step.fail(error.toString());
        }
      });
  }

  console.log();
  if (options.local) {
    console.log(`✅ Successfully created Expo module in ${chalk.bold.italic(relativePath)}`);
    const fromRoot = path.relative(host!, targetDir).split(path.sep).join('/');
    const importPath = fromRoot.startsWith('.') ? fromRoot : `./${fromRoot}`;
    printFurtherLocalInstructions(
      data.project.moduleName,
      options.barrel ? importPath : importPath + '/src/' + data.project.moduleName
    );
    if (data.project.platforms.includes('harmony')) {
      console.log(
        'Run npx expo run:harmony from the app root to compile the local module with the app.'
      );
    }
  } else {
    console.log('✅ Successfully created Expo module');
    printFurtherInstructions(targetDir, packageManager, options.example, data.project.platforms);
  }
}

async function resolvePackageManagerAsync(
  interactive: boolean,
  isLocal: boolean,
  options: CommandOptions
): Promise<PackageManagerName> {
  const defaultPackageManager: PackageManagerName = 'pnpm';

  if (options.packageManager) {
    return options.packageManager;
  }

  if (!interactive || isLocal) {
    return defaultPackageManager;
  }

  const { packageManager } = await prompts(getPackageManagerPrompt(defaultPackageManager), {
    onCancel: () => process.exit(0),
  });

  return packageManager ?? defaultPackageManager;
}

/**
 * Creates the module based on the `ejs` template (e.g. `expo-module-template` package).
 */
async function createModuleFromTemplate(
  templatePath: string,
  targetPath: string,
  data: SubstitutionData | LocalSubstitutionData
) {
  const snippetsDir = path.join(templatePath, 'snippets');
  const augmentedData = await buildAugmentedData(snippetsDir, data);
  await copyTemplateFiles(templatePath, targetPath, augmentedData, {
    platforms: data.project.platforms,
    platformsOnly: false,
    moduleType: data.type,
  });
  await copyFileSnippets(snippetsDir, data.project.features, data, targetPath);
}

async function createGitRepositoryAsync(targetDir: string) {
  // Check if we are inside a git repository already
  try {
    await spawnAsync('git', ['rev-parse', '--is-inside-work-tree'], {
      stdio: 'ignore',
      cwd: targetDir,
    });
    debug(chalk.dim('New project is already inside of a Git repository, skipping `git init`.'));
    return null;
  } catch (e: any) {
    if (e.errno === 'ENOENT') {
      debug(chalk.dim('Unable to initialize Git repo. `git` not in $PATH.'));
      return false;
    }
  }

  // Create a new git repository
  await spawnAsync('git', ['init'], { stdio: 'ignore', cwd: targetDir });
  await spawnAsync('git', ['add', '-A'], { stdio: 'ignore', cwd: targetDir });

  const commitMsg = `Initial commit\n\nGenerated by ${packageJson.name} ${packageJson.version}.`;
  await spawnAsync('git', ['commit', '-m', commitMsg], {
    stdio: 'ignore',
    cwd: targetDir,
  });

  debug(chalk.dim('Initialized a Git repository.'));
  return true;
}

/**
 * Asks the user for the package slug (npm package name).
 * In non-interactive mode, uses the target path or 'my-module' as default.
 */
async function askForPackageSlugAsync(
  customTargetPath: string | undefined,
  isLocal: boolean,
  options: CommandOptions
): Promise<string> {
  const interactive = isInteractive() && !options.yes;

  // In non-interactive mode, derive slug from target path or use default
  if (!interactive) {
    const targetBasename = customTargetPath && path.basename(customTargetPath);
    const slug =
      targetBasename && validateNpmPackage(targetBasename).validForNewPackages
        ? targetBasename
        : 'my-module';
    debug(`Non-interactive mode: using slug "${slug}"`);
    return slug;
  }

  const { slug } = await prompts(
    (isLocal ? getLocalFolderNamePrompt : getSlugPrompt)(customTargetPath),
    {
      onCancel: () => process.exit(0),
    }
  );
  return slug;
}

/**
 * Asks the user for some data necessary to render the template.
 * Some values may already be provided by command options, the prompt is skipped in that case.
 * In non-interactive mode, uses defaults or CLI-provided values.
 */
async function askForSubstitutionDataAsync(
  slug: string,
  isLocal: boolean,
  options: CommandOptions,
  host: string | null
): Promise<SubstitutionData | LocalSubstitutionData> {
  const interactive = isInteractive() && !options.yes;

  const platforms = await resolvePlatformsAsync(host, interactive, options);
  const rawFeatures = await resolveFeaturesAsync(interactive, options);
  const features = filterFeaturesByPlatforms(rawFeatures, platforms);

  if (!interactive) {
    return getSubstitutionDataFromOptions(slug, isLocal, options, platforms, features);
  }

  // Interactive mode: prompt for values, but skip prompts for CLI-provided values
  const promptQueries = await (
    isLocal ? getLocalSubstitutionDataPrompts : getSubstitutionDataPrompts
  )(slug);

  // Filter out prompts for values already provided via CLI
  const filteredPrompts = promptQueries.filter((prompt) => {
    const name = prompt.name as string;
    const cliValue = getCliValueForPrompt(name, options);
    return cliValue === undefined;
  });

  // Stop the process when the user cancels/exits the prompt.
  const onCancel = () => {
    process.exit(0);
  };

  // Get values from prompts
  const promptedValues =
    filteredPrompts.length > 0 ? await prompts(filteredPrompts, { onCancel }) : {};

  // Merge CLI-provided values with prompted values
  const rawName = options.name ?? promptedValues.name ?? slugToModuleName(slug);
  const name = resolveModuleName(rawName);
  const projectPackage = options.package ?? promptedValues.package ?? slugToAndroidPackage(slug);

  if (isLocal) {
    return {
      project: {
        slug,
        name,
        package: projectPackage,
        moduleName: handleSuffix(name, 'Module'),
        viewName: handleSuffix(name, 'View'),
        swiftUIViewName: handleSuffix(name, 'SwiftUIView'),
        swiftUIModifierName: handleSuffix(name, 'SwiftUIModifier'),
        composeViewName: handleSuffix(name, 'ComposeView'),
        composeModifierName: handleSuffix(name, 'ComposeModifier'),
        sharedObjectName: handleSuffix(name, 'Module') + 'SharedObject',
        platforms,
        features,
      },
      type: 'local',
    };
  }

  const description = options.description ?? promptedValues.description ?? 'My new module';
  const authorName = options.authorName ?? promptedValues.authorName ?? (await findMyName()) ?? '';
  const authorEmail =
    options.authorEmail ?? promptedValues.authorEmail ?? (await findGitHubEmail()) ?? '';
  const authorUrl = options.authorUrl ?? promptedValues.authorUrl ?? '';
  const repo = options.repo ?? promptedValues.repo ?? (await guessRepoUrl(authorUrl, slug)) ?? '';
  const license = options.license ?? promptedValues.license ?? 'MIT';
  const version = options.moduleVersion ?? promptedValues.version ?? '0.1.0';

  return {
    project: {
      slug,
      name,
      version,
      description,
      package: projectPackage,
      moduleName: handleSuffix(name, 'Module'),
      viewName: handleSuffix(name, 'View'),
      swiftUIViewName: handleSuffix(name, 'SwiftUIView'),
      swiftUIModifierName: handleSuffix(name, 'SwiftUIModifier'),
      composeViewName: handleSuffix(name, 'ComposeView'),
      composeModifierName: handleSuffix(name, 'ComposeModifier'),
      sharedObjectName: handleSuffix(name, 'Module') + 'SharedObject',
      platforms,
      features,
    },
    author: `${authorName} <${authorEmail}> (${authorUrl})`,
    license,
    repo,
    type: 'standalone',
  };
}

/**
 * Gets the CLI value for a given prompt name.
 */
function getCliValueForPrompt(promptName: string, options: CommandOptions): string | undefined {
  switch (promptName) {
    case 'name':
      return options.name;
    case 'description':
      return options.description;
    case 'package':
      return options.package;
    case 'authorName':
      return options.authorName;
    case 'authorEmail':
      return options.authorEmail;
    case 'authorUrl':
      return options.authorUrl;
    case 'repo':
      return options.repo;
    case 'license':
      return options.license;
    case 'version':
      return options.moduleVersion;
    default:
      return undefined;
  }
}

/**
 * Gets substitution data from CLI options and defaults (for non-interactive mode).
 */
async function getSubstitutionDataFromOptions(
  slug: string,
  isLocal: boolean,
  options: CommandOptions,
  platforms: Platform[],
  features: Feature[]
): Promise<SubstitutionData | LocalSubstitutionData> {
  const defaults: { field: string; value: string }[] = [];

  const rawName = options.name ?? slugToModuleName(slug);
  const name = resolveModuleName(rawName);
  if (options.name === undefined) defaults.push({ field: 'name', value: name });

  const projectPackage = options.package ?? slugToAndroidPackage(slug);
  if (options.package === undefined) defaults.push({ field: 'package', value: projectPackage });

  debug(`Non-interactive mode: name="${name}", package="${projectPackage}"`);

  if (isLocal) {
    const warning = buildDefaultsWarning(defaults);
    if (warning) process.stderr.write(chalk.yellow(warning) + '\n');

    return {
      project: {
        slug,
        name,
        package: projectPackage,
        moduleName: handleSuffix(name, 'Module'),
        viewName: handleSuffix(name, 'View'),
        swiftUIViewName: handleSuffix(name, 'SwiftUIView'),
        swiftUIModifierName: handleSuffix(name, 'SwiftUIModifier'),
        composeViewName: handleSuffix(name, 'ComposeView'),
        composeModifierName: handleSuffix(name, 'ComposeModifier'),
        sharedObjectName: handleSuffix(name, 'Module') + 'SharedObject',
        platforms,
        features,
      },
      type: 'local',
    };
  }

  const description = options.description ?? 'My new module';
  const authorName = options.authorName ?? (await findMyName()) ?? '';
  const authorEmail = options.authorEmail ?? (await findGitHubEmail()) ?? '';
  const authorUrl = options.authorUrl ?? '';
  const repo = options.repo ?? (await guessRepoUrl(authorUrl, slug)) ?? '';
  const license = options.license ?? 'MIT';
  const version = options.moduleVersion ?? '0.1.0';

  if (options.description === undefined)
    defaults.push({ field: 'description', value: description });
  if (options.authorName === undefined) defaults.push({ field: 'authorName', value: authorName });
  if (options.authorEmail === undefined)
    defaults.push({ field: 'authorEmail', value: authorEmail });
  if (options.authorUrl === undefined) defaults.push({ field: 'authorUrl', value: authorUrl });
  if (options.repo === undefined) defaults.push({ field: 'repo', value: repo });
  if (options.license === undefined) defaults.push({ field: 'license', value: license });
  if (options.moduleVersion === undefined) defaults.push({ field: 'version', value: version });

  debug(
    `Non-interactive mode: description="${description}", authorName="${authorName}", authorEmail="${authorEmail}", authorUrl="${authorUrl}", repo="${repo}", license="${license}", version="${version}"`
  );

  const warning = buildDefaultsWarning(defaults);
  if (warning) {
    process.stderr.write(chalk.yellow(warning) + '\n');
  }

  return {
    project: {
      slug,
      name,
      version,
      description,
      package: projectPackage,
      moduleName: handleSuffix(name, 'Module'),
      viewName: handleSuffix(name, 'View'),
      swiftUIViewName: handleSuffix(name, 'SwiftUIView'),
      swiftUIModifierName: handleSuffix(name, 'SwiftUIModifier'),
      composeViewName: handleSuffix(name, 'ComposeView'),
      composeModifierName: handleSuffix(name, 'ComposeModifier'),
      sharedObjectName: handleSuffix(name, 'Module') + 'SharedObject',
      platforms,
      features,
    },
    author: `${authorName} <${authorEmail}> (${authorUrl})`,
    license,
    repo,
    type: 'standalone',
  };
}

/**
 * Generates an `index.ts` barrel file that re-exports the module and view for local modules.
 */
async function generateBarrelFileAsync(
  targetPath: string,
  data: LocalSubstitutionData
): Promise<void> {
  const {
    moduleName,
    viewName,
    swiftUIViewName,
    swiftUIModifierName,
    composeViewName,
    composeModifierName,
    sharedObjectName,
    name,
    features,
  } = data.project;
  const lines = [
    `// Re-export the native module. On web, it will be resolved to ${moduleName}.web.ts`,
    `// and on native platforms to ${moduleName}.ts`,
    `import NativeModule from './src/${moduleName}';`,
    'export const helloAsync = () => NativeModule.helloAsync();',
    `export { default } from './src/${moduleName}';`,
  ];
  if (features.includes('View')) {
    lines.push(`export { default as ${viewName} } from './src/${viewName}';`);
  }
  if (features.includes('SwiftUIView')) {
    lines.push(`export { default as ${swiftUIViewName} } from './src/${swiftUIViewName}';`);
  }
  if (features.includes('ComposeView')) {
    lines.push(`export { default as ${composeViewName} } from './src/${composeViewName}';`);
  }
  if (features.includes('SwiftUIModifier')) {
    lines.push(`export * from './src/${swiftUIModifierName}';`);
  }
  if (features.includes('ComposeModifier')) {
    lines.push(`export * from './src/${composeModifierName}';`);
  }
  if (features.includes('SharedObject')) {
    lines.push(
      `export { create${sharedObjectName}, use${sharedObjectName} } from './src/${sharedObjectName}';`
    );
  }
  lines.push(`export * from './src/${name}.types';`, '');
  await fs.promises.writeFile(path.join(targetPath, 'index.ts'), lines.join('\n'), 'utf8');
}

/**
 * Prints how the user can follow up once the script finishes creating the module.
 */
function printFurtherInstructions(
  targetDir: string,
  packageManager: PackageManagerName,
  includesExample: boolean,
  platforms: Platform[]
) {
  if (includesExample) {
    const commands = [
      `cd ${path.relative(CWD, targetDir)}`,
      ...(platforms.includes('apple') ? [formatRunCommand(packageManager, 'open:ios')] : []),
      ...(platforms.includes('android') ? [formatRunCommand(packageManager, 'open:android')] : []),
      ...(platforms.includes('harmony') ? [formatRunCommand(packageManager, 'build:harmony')] : []),
    ];

    console.log();
    console.log('Next steps for the selected platforms');
    commands.forEach((command) => console.log(chalk.gray('>'), chalk.bold(command)));
    console.log();
  }
  console.log(`Learn more on Expo Modules APIs: ${chalk.blue.bold(DOCS_URL)}`);
}

function printFurtherLocalInstructions(moduleName: string, relativePath: string) {
  console.log();
  console.log(`You can now import this module inside your application.`);
  console.log(`For example, you can add these lines to your App.tsx or App.js file:`);
  console.log(chalk.gray.italic(`import ${moduleName} from '${relativePath}';`));
  console.log(chalk.gray.italic(`await ${moduleName}.helloAsync();`));
  console.log();
  console.log(`Learn more on Expo Modules APIs: ${chalk.blue.bold(DOCS_URL)}`);
  console.log(
    chalk.yellow(
      `Remember to re-build your native app (for example, with ${chalk.bold('npx expo run')}) when you make changes to the module. Native code changes are not reloaded with Fast Refresh.`
    )
  );
}

const program = new Command();

program.enablePositionalOptions();

program
  .name(packageJson.name)
  .version(packageJson.version, '-v, --version')
  .description(packageJson.description)
  .arguments('[path]')
  .option(
    '-s, --source <source_dir>',
    'Local path to the template. Defaults to @expo-rnoh/expo-module-template.'
  )
  .option('--with-readme', 'Whether to include README.md file.', false)
  .option('--with-changelog', 'Whether to include CHANGELOG.md file.', false)
  .option('--standalone', 'Create an independent npm library.')
  .option('--ignore-compatibility-check', 'Use the SDK 57 template even in an older app.')
  .option('--harmony', 'Use the bundled Expo RNOH template (default).')
  .option('-y, --yes', 'Use defaults without interactive prompts.')
  .option('--no-install', 'Skip installing dependencies and building the example.')
  .option('--no-git', 'Skip initializing the Git repository.')
  .option('--no-example', 'Skip creating the example app.')
  .option(
    '--local',
    'Whether to create a local module in the current project, skipping installing node_modules and creating the example directory.',
    false
  )
  .option('--barrel', 'Generate a root index.ts for a local module.', false)
  // Module configuration options (skip prompts when provided)
  .option('--name <name>', 'Native module name (e.g., MyModule).')
  .option('--description <description>', 'Module description.')
  .option('--package <package>', 'Android package name (e.g., expo.modules.mymodule).')
  .option('--author-name <name>', 'Author name for package.json.')
  .option('--author-email <email>', 'Author email for package.json.')
  .option('--author-url <url>', "URL to the author's profile (e.g., GitHub profile).")
  .option('--repo <url>', 'URL of the repository.')
  .option('--license <license>', 'License identifier for package.json (e.g., MIT).')
  .option('--module-version <version>', 'Initial version for package.json (e.g., 0.1.0).')
  .option(
    '-p, --platform <platforms...>',
    `Target platforms for the module. Available values: ${ALL_PLATFORMS.join(', ')}.`
  )
  .option(
    '--features <features...>',
    `Feature examples to include in the module. Use "all" to include all features, or specify any of: ${ALL_FEATURES.join(', ')}.`
  )
  .option('--full-example', 'Include all available feature examples.', false)
  .addOption(
    new Option(
      '--package-manager <manager>',
      `Package manager to use. Available values: ${PACKAGE_MANAGERS.join(', ')}.`
    ).choices([...PACKAGE_MANAGERS])
  )
  .action(main);

program
  .command('add-platform-support [path]')
  .description(
    'Add platform support to an existing Expo module. ' +
      'For example, add Android to an iOS-only module. ' +
      'Run from the module root, or pass the path as the first argument.'
  )
  .option(
    '-p, --platform <platforms...>',
    `Platforms to add. Available values: ${ALL_PLATFORMS.join(', ')}.`
  )
  .option(
    '--features <features...>',
    `Override best-effort feature detection. Values: ${ALL_FEATURES.join(', ')}.`
  )
  .option(
    '-s, --source <source_dir>',
    'Local path to the template. Defaults to @expo-rnoh/expo-module-template.'
  )
  .option('--ignore-compatibility-check', 'Add native platforms even in an older app.')
  .action(addPlatformSupport);

const isInProcessUnitTest =
  !!process.env.JEST_WORKER_ID && !process.argv[1]?.includes('create-expo-module');
if (!isInProcessUnitTest) {
  program.parseAsync(process.argv).catch((error: Error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
