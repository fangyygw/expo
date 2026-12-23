"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateXcodeProject = void 0;
exports.updateHarmonyProject = updateHarmonyProject;
var xcodeProjectUpdates_1 = require("./xcodeProjectUpdates");
Object.defineProperty(exports, "updateXcodeProject", { enumerable: true, get: function () { return xcodeProjectUpdates_1.updateXcodeProject; } });
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
/** Register named ArkTS ExpoModule subclasses from the app's watched directories.
 * Run after autolinking has emitted a fresh ExpoModulesProvider. */
function updateHarmonyProject({ projectRoot, etsRoot, watchedDirectories, }) {
    const root = node_fs_1.default.realpathSync(projectRoot);
    const provider = node_path_1.default.join(etsRoot, 'ExpoModulesProvider.ets');
    const base = node_fs_1.default.readFileSync(provider, 'utf8');
    const imports = [];
    const instances = [];
    const names = new Set(Array.from(base.matchAll(/new (\w+)\(context\)/g), (m) => m[1]));
    const files = new Map();
    const seen = new Set();
    function visit(dir) {
        if (seen.has(dir))
            return;
        seen.add(dir);
        for (const entry of node_fs_1.default
            .readdirSync(dir, { withFileTypes: true })
            .sort((a, b) => a.name.localeCompare(b.name))) {
            if (['node_modules', 'oh_modules', 'build', 'harmony'].includes(entry.name) ||
                entry.name.startsWith('.'))
                continue;
            const file = node_path_1.default.join(dir, entry.name);
            if (entry.isDirectory()) {
                visit(file);
                continue;
            }
            if (!entry.isFile() || !file.endsWith('.ets'))
                continue;
            const relative = node_path_1.default.relative(root, file).split(node_path_1.default.sep).join('/');
            if (!/^[\w./-]+$/.test(relative))
                throw new Error('Invalid inline module path: ' + relative);
            const code = node_fs_1.default.readFileSync(file, 'utf8');
            files.set(relative, code);
            for (const match of code.matchAll(/^\s*export\s+class\s+(\w+)\s+extends\s+(?:Expo)?Module\b/gm)) {
                const name = match[1];
                if (names.has(name))
                    throw new Error('Duplicate Harmony module class: ' + name);
                names.add(name);
                imports.push(`import { ${name} } from './ExpoInline/${relative.slice(0, -4)}';`);
                instances.push(`      new ${name}(context),`);
            }
        }
    }
    for (const dir of watchedDirectories) {
        const resolved = node_fs_1.default.realpathSync(node_path_1.default.resolve(root, dir));
        if (!resolved.startsWith(root + node_path_1.default.sep) ||
            etsRoot.startsWith(resolved + node_path_1.default.sep) ||
            resolved === etsRoot)
            throw new Error('Expected an inline module directory inside the app: ' + dir);
        visit(resolved);
    }
    if (!instances.length)
        return;
    const anchor = '    return [';
    if (base.split(anchor).length !== 2)
        throw new Error('Unexpected ExpoModulesProvider format');
    for (const [relative, code] of files) {
        const dest = node_path_1.default.join(etsRoot, 'ExpoInline', relative);
        node_fs_1.default.mkdirSync(node_path_1.default.dirname(dest), { recursive: true });
        node_fs_1.default.writeFileSync(dest, code);
    }
    node_fs_1.default.writeFileSync(provider, imports.join('\n') + '\n' + base.replace(anchor, [anchor, ...instances].join('\n')));
}
//# sourceMappingURL=index.js.map