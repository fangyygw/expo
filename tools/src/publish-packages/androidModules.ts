import type { ExpoModuleConfig, Package } from '../Packages';

type NativePackage = Pick<Package, 'packageName' | 'packageJson'>;

// Autolinking uses the dependency key, not the scoped name in the published
// package.json. The Gradle project path must use the same key as BareExpo.
export function nativeDependency(pkg: NativePackage) {
  const { packageName, packageJson } = pkg;
  const alias = (packageJson.harmony as { alias?: string } | undefined)?.alias;
  if (!alias || !packageName.startsWith('@expo-rnoh/')) {
    return { name: packageName, spec: 'workspace:*' };
  }
  return { name: alias, spec: `workspace:${packageName}@*` };
}

export function getPublicationCommands(pkg: NativePackage, config: ExpoModuleConfig) {
  const { name } = nativeDependency(pkg);
  const projects = new Set([config.android?.name ?? name.replace(/^@/g, '').replace(/\W+/g, '-')]);
  for (const subproject of config.android?.projects ?? []) {
    if (subproject.name) projects.add(subproject.name);
  }
  return [...projects].map((project) => `:${project}:expoPublish`);
}
