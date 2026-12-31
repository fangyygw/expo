import fs from 'fs/promises';
import path from 'path';

import type { ModuleDescriptor, ModuleDescriptorHarmony, PackageRevision } from '../types';

function parseJson5(raw: string): any {
  let out = '';
  let inString: '"' | "'" | null = null;
  let escaped = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]!;
    const next = raw[i + 1];
    if (inString) {
      out += ch;
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === inString) {
        inString = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      inString = ch;
      out += ch;
      continue;
    }
    if (ch === '/' && next === '/') {
      i += 2;
      while (i < raw.length && raw[i] !== '\n') i++;
      if (i < raw.length) out += '\n';
      continue;
    }
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < raw.length && !(raw[i] === '*' && raw[i + 1] === '/')) i++;
      i += 1;
      continue;
    }
    out += ch;
  }
  return JSON.parse(out.replace(/,\s*([}\]])/g, '$1'));
}

async function resolveSourceModuleAsync(root: string) {
  const file = path.join(root, 'src/main/module.json5');
  let contents: string;
  try {
    contents = await fs.readFile(file, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
  const { module } = parseJson5(contents);
  if (
    module?.type !== 'har' ||
    typeof module.name !== 'string' ||
    !/^[a-z][a-z0-9_]*$/.test(module.name)
  ) {
    throw new Error('Invalid Harmony source module in ' + file);
  }
  return { root, name: module.name as string };
}

export async function resolveModuleAsync(
  packageName: string,
  revision: PackageRevision
): Promise<ModuleDescriptorHarmony | null> {
  const config = revision.config?.rawConfig.harmony;
  if (!config) return null;
  const project = path.join(revision.path, 'harmony');
  // pnpm can expose this package under either the upstream alias or the scoped name.
  // Expo embeds its Harmony project under expo/harmony, with one manifest at the SDK root.
  const packageRoot =
    packageName === 'expo' && path.basename(revision.path) === 'harmony'
      ? path.dirname(revision.path)
      : revision.path;
  const manifest = JSON.parse(await fs.readFile(path.join(packageRoot, 'package.json'), 'utf8'));
  const alias = manifest.harmony?.alias ?? manifest.harmony?.upstream;
  if (typeof alias === 'string' && /^(?:@[a-z0-9-]+\/)?[a-z0-9-]+$/.test(alias)) {
    packageName = alias;
  }
  const sourceModule = await resolveSourceModuleAsync(project);
  const library = sourceModule?.root ?? path.join(project, 'library');
  const sourceDir = path.join(library, 'src/main/ets');
  const ohPackage = parseJson5(await fs.readFile(path.join(library, 'oh-package.json5'), 'utf8'));
  if (
    typeof ohPackage.name !== 'string' ||
    !/^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+$/.test(ohPackage.name) ||
    typeof ohPackage.version !== 'string'
  ) {
    throw new Error('Invalid Harmony package identity in ' + packageName);
  }
  if (!Array.isArray(config.modules)) throw new Error(`Invalid harmony.modules in ${packageName}`);
  if (
    config.permissions != null &&
    (!Array.isArray(config.permissions) ||
      !config.permissions.every(
        (name) => typeof name === 'string' && /^ohos\.permission\.[A-Z0-9_]+$/.test(name)
      ))
  ) {
    throw new Error('Invalid harmony.permissions in ' + packageName);
  }
  const views = config.views ?? {};
  const sources = config.sources ?? [];
  if (!Array.isArray(sources)) throw new Error('Invalid harmony.sources in ' + packageName);
  for (const [key, view] of Object.entries(views)) {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key) || !sources.includes(view)) {
      throw new Error('Invalid Harmony view in ' + packageName);
    }
  }
  for (const name of [...config.modules, ...sources]) {
    if (typeof name !== 'string' || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) {
      throw new Error(`Invalid Harmony module class in ${packageName}: ${name}`);
    }
    await fs.access(path.join(sourceDir, name + '.ets'));
  }
  return {
    packageName,
    ohPackageName: ohPackage.name,
    ohPackageVersion: ohPackage.version,
    sourceModule,
    harPath: sourceModule
      ? path.join(project, 'build/default/outputs/default', sourceModule.name + '.har')
      : path.join(project, 'library.har'),
    dependencies: ohPackage.dependencies ?? {},
    sourceDir,
    sources,
    views,
    modules: config.modules,
    permissions: config.permissions ?? [],
  };
}

export async function resolveExtraBuildDependenciesAsync() {
  return null;
}

// Only the registration list and view dispatch belong to the host.
export async function generateHarmonyProviderAsync(modules: ModuleDescriptor[], target: string) {
  if (!target || !target.endsWith('.ets')) {
    throw new Error('Expected a Harmony --target ending in .ets');
  }
  const output = path.dirname(target);
  const imports: string[] = [];
  const instances: string[] = [];
  const names = new Set<string>();
  const sources = new Map<string, string>();
  const views = new Map<string, string>();
  const components = new Map<string, string>();
  let core: string | undefined;
  for (const mod of modules) {
    if (!('ohPackageName' in mod)) throw new Error('Expected Harmony descriptors');
    if (mod.packageName === 'expo-modules-core') core = mod.ohPackageName;
    for (const key of Object.keys(mod.views)) {
      if (views.has(key)) throw new Error('Duplicate Harmony view: ' + key);
      const view = mod.views[key]!;
      const previous = components.get(view);
      if (previous && previous !== mod.ohPackageName)
        throw new Error('Duplicate Harmony component: ' + view);
      components.set(view, mod.ohPackageName);
      views.set(key, view);
    }
    for (const name of mod.modules) {
      if (names.has(name)) throw new Error('Duplicate Harmony module class: ' + name);
      names.add(name);
      imports.push(`import { ${name} } from '${mod.ohPackageName}';`);
      instances.push(`    new ${name}(context),`);
    }
  }
  if (!core) throw new Error('Missing expo-modules-core for Harmony');
  const provider = [
    `import { ExpoModule, ExpoModuleContext, ExpoPackage } from '${core}';`,
    "import { ComponentBuilderContext } from '@rnoh/react-native-openharmony';",
    "import { buildExpoSurface } from './ExpoSurface';",
    ...imports,
    '',
    'export class ExpoModulesProvider extends ExpoPackage {',
    '  public override createWrappedCustomRNComponentBuilderByComponentNameMap(): Map<string, WrappedBuilder<[ComponentBuilderContext]>> {',
    '    const builders = new Map<string, WrappedBuilder<[ComponentBuilderContext]>>();',
    "    builders.set('ExpoSurface', wrapBuilder(buildExpoSurface));",
    '    return builders;',
    '  }',
    '  override createModules(context: ExpoModuleContext): ExpoModule[] {',
    '    return [',
    ...instances.map((line) => '  ' + line),
    '    ];',
    '  }',
    '}',
    '',
  ].join('\n');
  const content = [
    "import { RNComponentContext } from '@rnoh/react-native-openharmony';",
    ...Array.from(components, ([view, owner]) => `import { ${view} } from '${owner}';`),
    '@Component',
    'export struct ExpoContent {',
    '  public ctx!: RNComponentContext;',
    "  @Prop name: string = '';",
    '  @Prop props: Record<string, Object> = {};',
    '  @Prop revision: number = 0;',
    "  @Prop viewId: string = '';",
    '  @Prop tag: number = 0;',
    '  build() {',
    '    Stack() {',
    ...Array.from(
      views,
      ([key, view]) => `      if (this.name === '${key}') {
        ${view}({ ctx: this.ctx, viewId: this.viewId, tag: this.tag, props: this.props, revision: this.revision })
      }`
    ),
    '    }',
    "    .width('100%')",
    "    .height('100%')",
    '  }',
    '}',
    '',
  ].join('\n');
  sources.set('ExpoContent.ets', content);
  sources.set(path.basename(target), provider);
  await fs.mkdir(output, { recursive: true });
  for (const [file, contents] of sources) {
    await fs.writeFile(path.join(output, file), contents);
  }
}
