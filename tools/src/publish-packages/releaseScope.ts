import type { Package } from '../Packages';

// The monorepo also contains unmodified third-party packages used as dependencies.
export function isReleasePackage(pkg: Pick<Package, 'packageName' | 'packageJson'>): boolean {
  const name = pkg.packageName;
  return (
    !pkg.packageJson.private &&
    (/^@expo-rnoh\/[a-z0-9][a-z0-9._-]*$/.test(name) ||
      name === 'create-expo-oh' ||
      name === 'create-expo-module-oh')
  );
}

export function assertReleasePackages(packages: Package[]) {
  const blocked = packages.filter((pkg) => !isReleasePackage(pkg));
  if (blocked.length) {
    throw new Error(
      'Outside the Expo RNOH release scope: ' + blocked.map((pkg) => pkg.packageName).join(', ')
    );
  }
}
