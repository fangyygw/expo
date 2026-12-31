"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveModuleAsync = resolveModuleAsync;
exports.resolveExtraBuildDependenciesAsync = resolveExtraBuildDependenciesAsync;
exports.generateHarmonyProviderAsync = generateHarmonyProviderAsync;
const promises_1 = __importDefault(require("fs/promises"));
const path_1 = __importDefault(require("path"));
function parseJson5(raw) {
    let out = '';
    let inString = null;
    let escaped = false;
    for (let i = 0; i < raw.length; i++) {
        const ch = raw[i];
        const next = raw[i + 1];
        if (inString) {
            out += ch;
            if (escaped) {
                escaped = false;
            }
            else if (ch === '\\') {
                escaped = true;
            }
            else if (ch === inString) {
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
            while (i < raw.length && raw[i] !== '\n')
                i++;
            if (i < raw.length)
                out += '\n';
            continue;
        }
        if (ch === '/' && next === '*') {
            i += 2;
            while (i < raw.length && !(raw[i] === '*' && raw[i + 1] === '/'))
                i++;
            i += 1;
            continue;
        }
        out += ch;
    }
    return JSON.parse(out.replace(/,\s*([}\]])/g, '$1'));
}
async function resolveSourceModuleAsync(root) {
    const file = path_1.default.join(root, 'src/main/module.json5');
    let contents;
    try {
        contents = await promises_1.default.readFile(file, 'utf8');
    }
    catch (error) {
        if (error.code === 'ENOENT')
            return undefined;
        throw error;
    }
    const { module } = parseJson5(contents);
    if (module?.type !== 'har' ||
        typeof module.name !== 'string' ||
        !/^[a-z][a-z0-9_]*$/.test(module.name)) {
        throw new Error('Invalid Harmony source module in ' + file);
    }
    return { root, name: module.name };
}
async function resolveModuleAsync(packageName, revision) {
    const config = revision.config?.rawConfig.harmony;
    if (!config)
        return null;
    const project = path_1.default.join(revision.path, 'harmony');
    // pnpm can expose this package under either the upstream alias or the scoped name.
    // Expo embeds its Harmony project under expo/harmony, with one manifest at the SDK root.
    const packageRoot = packageName === 'expo' && path_1.default.basename(revision.path) === 'harmony'
        ? path_1.default.dirname(revision.path)
        : revision.path;
    const manifest = JSON.parse(await promises_1.default.readFile(path_1.default.join(packageRoot, 'package.json'), 'utf8'));
    const alias = manifest.harmony?.alias ?? manifest.harmony?.upstream;
    if (typeof alias === 'string' && /^(?:@[a-z0-9-]+\/)?[a-z0-9-]+$/.test(alias)) {
        packageName = alias;
    }
    const sourceModule = await resolveSourceModuleAsync(project);
    const library = sourceModule?.root ?? path_1.default.join(project, 'library');
    const sourceDir = path_1.default.join(library, 'src/main/ets');
    const ohPackage = parseJson5(await promises_1.default.readFile(path_1.default.join(library, 'oh-package.json5'), 'utf8'));
    if (typeof ohPackage.name !== 'string' ||
        !/^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+$/.test(ohPackage.name) ||
        typeof ohPackage.version !== 'string') {
        throw new Error('Invalid Harmony package identity in ' + packageName);
    }
    if (!Array.isArray(config.modules))
        throw new Error(`Invalid harmony.modules in ${packageName}`);
    if (config.permissions != null &&
        (!Array.isArray(config.permissions) ||
            !config.permissions.every((name) => typeof name === 'string' && /^ohos\.permission\.[A-Z0-9_]+$/.test(name)))) {
        throw new Error('Invalid harmony.permissions in ' + packageName);
    }
    const views = config.views ?? {};
    const sources = config.sources ?? [];
    if (!Array.isArray(sources))
        throw new Error('Invalid harmony.sources in ' + packageName);
    for (const [key, view] of Object.entries(views)) {
        if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key) || !sources.includes(view)) {
            throw new Error('Invalid Harmony view in ' + packageName);
        }
    }
    for (const name of [...config.modules, ...sources]) {
        if (typeof name !== 'string' || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) {
            throw new Error(`Invalid Harmony module class in ${packageName}: ${name}`);
        }
        await promises_1.default.access(path_1.default.join(sourceDir, name + '.ets'));
    }
    return {
        packageName,
        ohPackageName: ohPackage.name,
        ohPackageVersion: ohPackage.version,
        sourceModule,
        harPath: sourceModule
            ? path_1.default.join(project, 'build/default/outputs/default', sourceModule.name + '.har')
            : path_1.default.join(project, 'library.har'),
        dependencies: ohPackage.dependencies ?? {},
        sourceDir,
        sources,
        views,
        modules: config.modules,
        permissions: config.permissions ?? [],
    };
}
async function resolveExtraBuildDependenciesAsync() {
    return null;
}
// Only the registration list and view dispatch belong to the host.
async function generateHarmonyProviderAsync(modules, target) {
    if (!target || !target.endsWith('.ets')) {
        throw new Error('Expected a Harmony --target ending in .ets');
    }
    const output = path_1.default.dirname(target);
    const imports = [];
    const instances = [];
    const names = new Set();
    const sources = new Map();
    const views = new Map();
    const components = new Map();
    let core;
    for (const mod of modules) {
        if (!('ohPackageName' in mod))
            throw new Error('Expected Harmony descriptors');
        if (mod.packageName === 'expo-modules-core')
            core = mod.ohPackageName;
        for (const key of Object.keys(mod.views)) {
            if (views.has(key))
                throw new Error('Duplicate Harmony view: ' + key);
            const view = mod.views[key];
            const previous = components.get(view);
            if (previous && previous !== mod.ohPackageName)
                throw new Error('Duplicate Harmony component: ' + view);
            components.set(view, mod.ohPackageName);
            views.set(key, view);
        }
        for (const name of mod.modules) {
            if (names.has(name))
                throw new Error('Duplicate Harmony module class: ' + name);
            names.add(name);
            imports.push(`import { ${name} } from '${mod.ohPackageName}';`);
            instances.push(`    new ${name}(context),`);
        }
    }
    if (!core)
        throw new Error('Missing expo-modules-core for Harmony');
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
        ...Array.from(views, ([key, view]) => `      if (this.name === '${key}') {
        ${view}({ ctx: this.ctx, viewId: this.viewId, tag: this.tag, props: this.props, revision: this.revision })
      }`),
        '    }',
        "    .width('100%')",
        "    .height('100%')",
        '  }',
        '}',
        '',
    ].join('\n');
    sources.set('ExpoContent.ets', content);
    sources.set(path_1.default.basename(target), provider);
    await promises_1.default.mkdir(output, { recursive: true });
    for (const [file, contents] of sources) {
        await promises_1.default.writeFile(path_1.default.join(output, file), contents);
    }
}
//# sourceMappingURL=harmony.js.map