export { updateXcodeProject, type InlineModulesXcodeParams } from './xcodeProjectUpdates';

import fs from 'node:fs';
import path from 'node:path';

/** Register named ArkTS ExpoModule subclasses from the app's watched directories.
 * Run after autolinking has emitted a fresh ExpoModulesProvider. */
export function updateHarmonyProject({
  projectRoot,
  etsRoot,
  watchedDirectories,
}: {
  projectRoot: string;
  etsRoot: string;
  watchedDirectories: string[];
}) {
  const root = fs.realpathSync(projectRoot);
  const provider = path.join(etsRoot, 'ExpoModulesProvider.ets');
  const base = fs.readFileSync(provider, 'utf8');
  const imports: string[] = [];
  const instances: string[] = [];
  const names = new Set(Array.from(base.matchAll(/new (\w+)\(context\)/g), (m) => m[1]));
  const files = new Map<string, string>();
  const seen = new Set<string>();
  function visit(dir: string) {
    if (seen.has(dir)) return;
    seen.add(dir);
    for (const entry of fs
      .readdirSync(dir, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name))) {
      if (
        ['node_modules', 'oh_modules', 'build', 'harmony'].includes(entry.name) ||
        entry.name.startsWith('.')
      )
        continue;
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        visit(file);
        continue;
      }
      if (!entry.isFile() || !file.endsWith('.ets')) continue;
      const relative = path.relative(root, file).split(path.sep).join('/');
      if (!/^[\w./-]+$/.test(relative)) throw new Error('Invalid inline module path: ' + relative);
      const code = fs.readFileSync(file, 'utf8');
      files.set(relative, code);
      for (const match of code.matchAll(/^\s*export\s+class\s+(\w+)\s+extends\s+(?:Expo)?Module\b/gm)) {
        const name = match[1];
        if (names.has(name)) throw new Error('Duplicate Harmony module class: ' + name);
        names.add(name);
        imports.push(`import { ${name} } from './ExpoInline/${relative.slice(0, -4)}';`);
        instances.push(`      new ${name}(context),`);
      }
    }
  }
  for (const dir of watchedDirectories) {
    const resolved = fs.realpathSync(path.resolve(root, dir));
    if (
      !resolved.startsWith(root + path.sep) ||
      etsRoot.startsWith(resolved + path.sep) ||
      resolved === etsRoot
    )
      throw new Error('Expected an inline module directory inside the app: ' + dir);
    visit(resolved);
  }
  if (!instances.length) return;
  const anchor = '    return [';
  if (base.split(anchor).length !== 2) throw new Error('Unexpected ExpoModulesProvider format');
  for (const [relative, code] of files) {
    const dest = path.join(etsRoot, 'ExpoInline', relative);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, code);
  }
  fs.writeFileSync(
    provider,
    imports.join('\n') + '\n' + base.replace(anchor, [anchor, ...instances].join('\n'))
  );
}
