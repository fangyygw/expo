"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getHarmonyAliases = getHarmonyAliases;
exports.createHarmonyResolver = createHarmonyResolver;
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
function createHarmonyResolver(projectRoot, resolve, harmonyAliases = {}) {
    const manifest = resolve_from_1.default.silent(projectRoot, '@react-native-ohos/react-native-screens/package.json');
    const screens = manifest && require(manifest).version === '4.9.1' ? path_1.default.dirname(manifest) : null;
    const harmonyAssetRegistryRaw = resolve_from_1.default.silent(projectRoot, '@react-native-oh/react-native-harmony/Libraries/Image/AssetRegistry.harmony');
    const harmonyAssetRegistry = harmonyAssetRegistryRaw
        ? fs_1.default.realpathSync(harmonyAssetRegistryRaw)
        : null;
    const hasHarmonyAliases = Object.keys(harmonyAliases).length > 0;
    return (context, name, platform) => {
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
                filePath: (0, resolve_from_1.default)(projectRoot, '@react-native-oh/react-native-harmony/Libraries/Renderer/shims/ReactFabric'),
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
}
//# sourceMappingURL=harmonyResolver.js.map