import fs from 'node:fs';
import path from 'node:path';

import { CommandError, type Options } from './Options';
import { readDocument, writeDocuments, type Document } from './harmonyFiles';
import {
  addScheme,
  removeScheme,
  getSchemes,
  normalizeScheme,
  schemeStatus,
  expoSchemes,
} from './harmonyManifest.cjs';

export { openAsync, escapeUri } from './harmonyDevice';
export { normalizeScheme };
type Target = Pick<Options, 'projectRoot' | 'modulePath' | 'ability'>;
type Edit = Target & Pick<Options, 'uri' | 'dryRun'>;
const moduleFile = 'entry/src/main/module.json5';
const marker = '.expo-rnoh-generated';
const schemeRecord = '.expo-rnoh-schemes.json';
const dynamicFiles = ['app.config.js', 'app.config.ts', 'app.config.mjs', 'app.config.cjs'];

function staticConfig(root: string) {
  return ['app.config.json', 'app.json']
    .map((name) => path.join(root, name))
    .find((file) => fs.existsSync(file));
}
function nativePath(root: string) {
  return [
    'harmony/' + moduleFile,
    moduleFile,
    'src/main/module.json5',
    'module.json5',
    '.expo/harmony-host/' + moduleFile,
  ]
    .map((file) => path.resolve(root, file))
    .find((file) => fs.existsSync(file));
}
function harmonyConfig(root: string) {
  const file = staticConfig(root);
  if (!file) return;
  const doc = readDocument(file);
  const exp = doc.value.expo ?? doc.value;
  if (exp.harmony || exp.platforms?.includes('harmony')) return file;
  return;
}
export function isAvailable(projectRoot: string): boolean {
  if (nativePath(projectRoot)) return true;
  try {
    return !!harmonyConfig(projectRoot);
  } catch {
    return false;
  }
}
export function getConfigPath(projectRoot: string): string {
  const file = nativePath(projectRoot) ?? harmonyConfig(projectRoot);
  if (!file)
    throw new CommandError(
      'No HarmonyOS project found. Provide --module-path or run expo prebuild -p harmony.'
    );
  return file;
}
function managedRoot(file: string) {
  // Discover the project from the selected manifest, including when invoked
  // from the native project or a custom --module-path outside the working tree.
  const host = path.resolve(path.dirname(file), '../../..');
  if (!fs.existsSync(path.join(host, marker))) return;
  const owner = fs.readFileSync(path.join(host, marker), 'utf8').trim();
  if (owner === 'create-expo') return path.dirname(host);
  if (owner === 'expo-rnoh' && path.basename(host) === 'harmony-host')
    return path.resolve(host, '../..');
  return;
}
function locate(options: Target, editing = false) {
  const file = options.modulePath
    ? path.resolve(options.projectRoot, options.modulePath)
    : getConfigPath(options.projectRoot);
  const selected = readDocument(file);
  const native =
    options.modulePath || path.basename(file) === 'module.json5' ? selected : undefined;
  const ability = options.ability ?? native?.value.module?.mainElement ?? 'EntryAbility';
  const root = native ? managedRoot(file) : path.resolve(options.projectRoot);
  const main = ability === (native?.value.module?.mainElement ?? 'EntryAbility');
  let config: Document | undefined;
  if (root && main) {
    const dynamic = dynamicFiles.find((name) => fs.existsSync(path.join(root, name)));
    if (dynamic && editing)
      throw new CommandError(
        'This project uses ' +
          dynamic +
          '. Edit its scheme configuration and run expo prebuild -p harmony.'
      );
    const source = staticConfig(root);
    if (!dynamic && source) config = native ? readDocument(source) : selected;
    if (!config && editing)
      throw new CommandError('No editable Expo config for this managed HarmonyOS project.');
  }
  const exp = config?.value.expo ?? config?.value;
  if (!native && !exp)
    throw new CommandError('No HarmonyOS entry module or static Expo configuration found.');
  if (!main && !native) throw new CommandError('A named ability requires a native module.json5.');
  return { native, ability, config, exp };
}

export async function getAsync(options: Target): Promise<string[]> {
  const { native, ability, exp } = locate(options);
  return native ? getSchemes(native.value, ability) : expoSchemes(exp);
}

export async function getProjectIdAsync(options: Target): Promise<string> {
  const { native, exp } = locate({ ...options, ability: undefined });
  if (native) {
    const appScope = path.resolve(path.dirname(native.file), '../../../AppScope/app.json5');
    if (fs.existsSync(appScope)) {
      const name = readDocument(appScope).value.app?.bundleName;
      if (typeof name === 'string' && name) return name;
    }
  }
  if (exp?.harmony?.bundleName) return exp.harmony.bundleName;
  throw new CommandError('Cannot resolve the HarmonyOS bundle name. Use --bundle-name.');
}

function change(options: Edit, adding: boolean): boolean {
  const { native, ability, config, exp } = locate(options, true);
  const scheme = normalizeScheme(options.uri);
  if (scheme === 'http' || scheme === 'https')
    throw new CommandError('Use a verified App Link configuration for HTTP(S) URLs.');
  const docs: Document[] = [];
  const verb = adding ? 'add' : 'remove';
  if (native) {
    const status = schemeStatus(native.value, scheme, ability);
    if (status === 'restricted')
      throw new CommandError(
        'Existing URI rule has extra constraints. Edit module.json5 manually to preserve them.'
      );
    if (
      adding &&
      native.value.module.abilities.some(
        (a: { name: string }) =>
          a.name !== ability && schemeStatus(native.value, scheme, a.name) === 'restricted'
      )
    )
      throw new CommandError('Another ability has a restricted URI rule for this scheme.');
    if ((adding ? addScheme : removeScheme)(native.value, scheme, ability)) docs.push(native);
  }
  if (config) {
    const current = expoSchemes(exp);
    if (adding !== current.includes(scheme)) {
      // Change the shared field only for a single-platform application. In a mixed
      // project keep other platforms intact by writing the effective Harmony list.
      const single =
        Array.isArray(exp.platforms) &&
        exp.platforms.length === 1 &&
        exp.platforms[0] === 'harmony';
      const target = single && exp.harmony?.scheme == null ? exp : (exp.harmony ??= {});
      const next = adding ? [...current, scheme] : current.filter((value) => value !== scheme);
      target.scheme = next.length === 1 ? next[0] : next;
      docs.push(config);
    }
    if (native && docs.includes(native)) {
      const state = readDocument(
        path.resolve(path.dirname(native.file), '../../..', schemeRecord),
        true
      );
      if (!state.source) state.value = { version: 1, ability, schemes: [] };
      const record = state.value;
      if (record.version !== 1 || record.ability !== ability || !Array.isArray(record.schemes))
        throw new CommandError(
          'Invalid Harmony scheme ownership record. Rebuild the managed project.'
        );
      const keep = record.schemes.filter((value: string) => value !== scheme);
      if (adding) keep.push(scheme);
      record.schemes = keep;
      docs.push(state);
    }
  }
  if (!docs.length) {
    console.log(
      'HarmonyOS: ' + scheme + (adding ? ' is already registered.' : ' is not registered.')
    );
    return false;
  }
  if (options.dryRun) {
    for (const doc of docs)
      console.log(
        'Would ' + verb + ' ' + scheme + ' in ' + path.relative(options.projectRoot, doc.file)
      );
    return false;
  }
  writeDocuments(docs);
  console.log(
    config
      ? 'Rebuild and reinstall the HarmonyOS app to apply the updated Expo configuration.'
      : 'Rebuild and reinstall the HarmonyOS app to apply the new registration.'
  );
  return true;
}
function edit(options: Edit, adding: boolean) {
  try {
    return change(options, adding);
  } catch (error) {
    if (error instanceof CommandError) throw error;
    throw new CommandError(
      error instanceof Error ? error.message : 'Could not edit the HarmonyOS scheme.'
    );
  }
}
export async function addAsync(options: Edit): Promise<boolean> {
  return edit(options, true);
}
export async function removeAsync(options: Edit): Promise<boolean> {
  return edit(options, false);
}
