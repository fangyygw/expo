"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getHarmonyAliases = getHarmonyAliases;
exports.createHarmonyResolver = createHarmonyResolver;
exports.withCompanionFiles = withCompanionFiles;
const fs_1 = __importDefault(require("fs"));
const module_1 = require("module");
const path_1 = __importDefault(require("path"));
const resolve_from_1 = __importDefault(require("resolve-from"));
// Read the installed manifest through the import alias. Node's exports field
// may hide both package.json and the root entry (subpath-only packages).
function getHarmonyAliases(projectRoot, names) {
    const aliases = {};
    const fromProject = (0, module_1.createRequire)(path_1.default.resolve(projectRoot, 'package.json'));
    for (const name of names) {
        if (!/^(?:@[\w.-]+\/)?[\w-][\w.-]*$/.test(name))
            continue;
        let file = resolve_from_1.default.silent(projectRoot, name + '/package.json');
        if (!file) {
            for (const dir of fromProject.resolve.paths(name) ?? []) {
                const candidate = path_1.default.join(dir, name, 'package.json');
                if (fs_1.default.statSync(candidate, { throwIfNoEntry: false })?.isFile()) {
                    file = candidate;
                    break;
                }
            }
        }
        if (!file)
            continue;
        const installed = JSON.parse(fs_1.default.readFileSync(file, 'utf8'));
        if (typeof installed.name === 'string' &&
            installed.name !== name &&
            installed.harmony?.alias === name) {
            aliases[installed.name] = fs_1.default.realpathSync(path_1.default.dirname(file));
        }
    }
    return aliases;
}
// Keep the RNOH-specific component bindings in the SDK so apps can use
// getDefaultConfig() unchanged, including with pnpm's separate package roots.
function createHarmonyResolver(projectRoot, resolve, harmonyAliases = {}, companions) {
    const runtimeRoot = companions?.root ?? projectRoot;
    const manifest = resolve_from_1.default.silent(runtimeRoot, '@react-native-ohos/react-native-screens/package.json');
    const screens = manifest && require(manifest).version === '4.9.1' ? path_1.default.dirname(manifest) : null;
    const harmonyAssetRegistryRaw = resolve_from_1.default.silent(runtimeRoot, '@react-native-oh/react-native-harmony/Libraries/Image/AssetRegistry.harmony');
    const harmonyAssetRegistry = harmonyAssetRegistryRaw
        ? fs_1.default.realpathSync(harmonyAssetRegistryRaw)
        : null;
    const hasHarmonyAliases = Object.keys(harmonyAliases).length > 0;
    const resolver = (context, name, platform) => {
        if (platform !== 'harmony') {
            return typeof context.resolveRequest === 'function'
                ? context.resolveRequest(context, name, platform)
                : resolve(context, name, platform);
        }
        const origin = context.originModulePath;
        if (harmonyAssetRegistry &&
            /^@react-native\/assets-registry\/registry(\.js)?$/.test(name) &&
            origin !== harmonyAssetRegistry &&
            origin !== harmonyAssetRegistryRaw) {
            let isSelf = false;
            if (origin) {
                try {
                    isSelf = fs_1.default.realpathSync(origin) === harmonyAssetRegistry;
                }
                catch { }
            }
            if (!isSelf) {
                return { type: 'sourceFile', filePath: harmonyAssetRegistry };
            }
        }
        if (screens &&
            /ScreenContentWrapperNativeComponent(?:\.ts)?$/.test(name) &&
            /[/\\]react-native-screens[/\\]/.test(origin)) {
            return {
                type: 'sourceFile',
                filePath: path_1.default.join(screens, 'src/specs/ScreenContentWrapperNativeComponent.ts'),
            };
        }
        // 4.9.1's JS serializes this prop as a string. Its Fabric binder expects bool.
        if (screens &&
            name === '../utils' &&
            path_1.default.dirname(origin) === path_1.default.join(screens, 'src/components')) {
            return { type: 'sourceFile', filePath: require.resolve('./harmonyScreenProps') };
        }
        if (name.endsWith('/Libraries/Renderer/shims/ReactNative') &&
            origin.includes('react-native-gesture-handler')) {
            return {
                type: 'sourceFile',
                filePath: (0, resolve_from_1.default)(runtimeRoot, '@react-native-oh/react-native-harmony/Libraries/Renderer/shims/ReactFabric'),
            };
        }
        const harmonyContext = hasHarmonyAliases
            ? {
                ...context,
                extraNodeModules: {
                    ...context.extraNodeModules,
                    ...harmonyAliases,
                },
            }
            : context;
        return resolve(harmonyContext, name, platform);
    };
    return companions ? withCompanionFiles(resolver, companions, projectRoot) : resolver;
}
// Resolve relative imports as if they originated in the official package. Only the
// listed files live in the companion. Nothing is written to the published package.
function withCompanionFiles(resolve, index, appRoot = path_1.default.dirname(index.root)) {
    const virtual = new Map();
    const original = new Map();
    const platformFiles = new Map();
    const subpathExports = new Map();
    const extension = /(?:\.(?:ios|android|native))?\.[cm]?[jt]sx?$/;
    for (const [pkgName, item] of Object.entries(index.modules)) {
        if (!item.source)
            continue;
        for (const relative of item.files) {
            const file = path_1.default.join(item.dir, 'overlay', relative);
            const key = path_1.default.join(item.source, relative);
            original.set(file, key);
            virtual.set(key, file);
            if (/\.harmony\.[cm]?[jt]sx?$/.test(key)) {
                platformFiles.set(key.replace(/\.harmony\.[cm]?[jt]sx?$/, ''), file);
            }
        }
        if (item.exports) {
            for (const [subpath, relative] of Object.entries(item.exports)) {
                if (!subpath.startsWith('./'))
                    continue;
                const target = path_1.default.join(item.dir, 'overlay', relative);
                subpathExports.set(pkgName + '/' + subpath.slice(2), target);
            }
        }
    }
    const runtimeModules = path_1.default.join(index.root, 'node_modules');
    // RNOH packages import their upstream peers' dependencies (e.g. warn-once).
    // With isolated pnpm layouts these are visible only from the peer itself.
    const peerPaths = new Map();
    // Reanimated checks the JS peer's version. RNOH's alias for the native
    // adapter has an independent version and must not answer that request.
    const peerManifests = new Map();
    for (const peer of ['react-native-worklets', 'react-native-reanimated']) {
        const adapter = resolve_from_1.default.silent(index.root, '@react-native-ohos/' + peer + '/package.json');
        if (adapter)
            peerManifests.set(peer + '/package.json', (0, module_1.createRequire)(adapter).resolve(peer + '/package.json'));
    }
    const adapterRoots = [
        path_1.default.join(runtimeModules, '@react-native-ohos') + path_1.default.sep,
        path_1.default.join(runtimeModules, '@oh-rn') + path_1.default.sep,
    ];
    return (context, name, platform) => {
        if (platform !== 'harmony')
            return resolve(context, name, platform);
        const originModulePath = original.get(context.originModulePath) ?? context.originModulePath;
        // A Harmony adapter may deliberately delegate to the upstream iOS implementation
        // (e.g. expo-symbols/materialImageSource). Never map that request back to itself.
        if (/\.(?:ios|android|web)(?:\.[cm]?[jt]sx?)?$/.test(name))
            return resolve({ ...context, originModulePath }, name, platform);
        const manifestFile = peerManifests.get(name);
        if (manifestFile && originModulePath.startsWith(runtimeModules + path_1.default.sep))
            return { type: 'sourceFile', filePath: manifestFile };
        let lookup = context.nodeModulesPaths ?? [];
        const adapterRoot = adapterRoots.find((prefix) => originModulePath.startsWith(prefix));
        if (adapterRoot) {
            const peer = originModulePath.slice(adapterRoot.length).split(path_1.default.sep)[0];
            if (!peerPaths.has(peer)) {
                const manifest = resolve_from_1.default.silent(appRoot, peer + '/package.json');
                peerPaths.set(peer, manifest
                    ? ((0, module_1.createRequire)(manifest).resolve.paths(peer) ?? []).filter((dir) => dir.endsWith('node_modules'))
                    : []);
            }
            lookup = [...lookup, ...peerPaths.get(peer)];
        }
        const next = { ...context, originModulePath, nodeModulesPaths: [...lookup, runtimeModules] };
        if (name.startsWith('.') || path_1.default.isAbsolute(name)) {
            const key = path_1.default.resolve(path_1.default.dirname(originModulePath), name);
            const file = platformFiles.get(key.replace(extension, '')) ??
                virtual.get(key) ??
                virtual.get(key + '.ts') ??
                virtual.get(key + '.tsx') ??
                virtual.get(key + '.js') ??
                platformFiles.get(path_1.default.join(key, 'index')) ??
                virtual.get(path_1.default.join(key, 'index.ts')) ??
                virtual.get(path_1.default.join(key, 'index.tsx')) ??
                virtual.get(path_1.default.join(key, 'index.js'));
            if (file && file !== context.originModulePath) {
                return { type: 'sourceFile', filePath: file };
            }
        }
        const exported = subpathExports.get(name);
        if (exported) {
            return { type: 'sourceFile', filePath: exported };
        }
        // Additional imports such as expo-modules-core/src/HarmonyPlayer don't
        // exist in the upstream package. Expose only files named by the catalog.
        const entry = index.modules[name]?.source;
        if (entry) {
            const override = platformFiles.get(path_1.default.join(entry, 'index'));
            if (override)
                return { type: 'sourceFile', filePath: override };
        }
        if (name.includes('/')) {
            const key = name
                .split('/')
                .slice(0, name.startsWith('@') ? 2 : 1)
                .join('/');
            const source = index.modules[key]?.source;
            if (source &&
                (name.startsWith(key + '/src/') || name.startsWith(key + '/build/'))) {
                const base = path_1.default.join(source, name.slice(key.length + 1));
                for (const suffix of ['', '.ts', '.tsx', '.js']) {
                    const file = virtual.get(base + suffix);
                    if (file)
                        return { type: 'sourceFile', filePath: file };
                }
            }
        }
        const result = resolve(next, name, platform);
        if (result.type !== 'sourceFile')
            return result;
        const file = platformFiles.get(result.filePath.replace(extension, '')) ?? virtual.get(result.filePath);
        return file && file !== context.originModulePath
            ? { type: 'sourceFile', filePath: file }
            : result;
    };
}
//# sourceMappingURL=harmonyResolver.js.map