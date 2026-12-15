import { sourceFor } from './receivers';
import { catalogs, loaders } from './apiCatalog';

// This test only compares named root exports. Accessing native getters or invoking
// constructors while scanning the catalog could start work or require permission.
export function inspectExports() {
  const names = new Map<string, Set<string>>();
  for (const list of Object.values(catalogs))
    for (const item of list()) {
      const keys = names.get(item.entry) ?? new Set<string>();
      keys.add(item.key.split(/[.#@]/)[0]!);
      names.set(item.entry, keys);
    }
  const missing: string[] = [],
    unloaded: string[] = [];
  let indirect = 0;
  let declared = 0,
    found = 0;
  for (const [entry, load] of Object.entries(loaders)) {
    const keys = names.get(entry) ?? new Set<string>();
    for (const key of keys) {
      if (
        sourceFor(entry, key) &&
        !(entry === 'expo-app-metrics' && key === 'NetworkRequestObserver') &&
        !(entry === 'expo-camera' && key === 'PictureRef')
      ) {
        indirect++;
        keys.delete(key);
      }
    }
    declared += keys.size;
    try {
      const target = load();
      if (target == null) throw new Error('empty');
      for (const key of keys) {
        if (key in Object(target)) found++;
        else missing.push(entry + ':' + key);
      }
    } catch {
      unloaded.push(entry);
    }
  }
  const entries = Object.keys(loaders).length;
  return { entries, declared, found, missing, unloaded, indirect };
}
export type Inventory = ReturnType<typeof inspectExports>;
