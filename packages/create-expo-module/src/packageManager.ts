import spawnAsync from '@expo/spawn-async';
import { execFileSync, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export const PACKAGE_MANAGERS = ['npm', 'pnpm', 'yarn', 'bun'] as const;
export type PackageManagerName = (typeof PACKAGE_MANAGERS)[number];

// Let pnpm match its own workspace globs and exclusions. A workspace may
// already include packages/* without including their example apps.
export function isPnpmWorkspaceMember(dir: string) {
  let root = path.dirname(dir);
  while (!fs.existsSync(path.join(root, 'pnpm-workspace.yaml'))) {
    const parent = path.dirname(root);
    if (root === parent) return false;
    root = parent;
  }
  try {
    const result = execFileSync('pnpm', ['list', '--recursive', '--depth', '-1', '--json'], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    const members: { path: string }[] = JSON.parse(result.slice(result.search(/^\[\s*[{\]]/m)));
    const target = fs.realpathSync(dir);
    return members.some((member) => fs.realpathSync(member.path) === target);
  } catch {
    // Keep the workspace's own configuration if this pnpm version cannot list it.
    return true;
  }
}

export function isPackageManagerName(value: string | undefined): value is PackageManagerName {
  return !!value && (PACKAGE_MANAGERS as readonly string[]).includes(value);
}

/** Determine which package manager to use for installing dependencies based on how the process was started. */
export function resolvePackageManager(): PackageManagerName {
  // Attempt to detect if the user started the command using `yarn` or `pnpm`
  const userAgent = process.env.npm_config_user_agent;

  if (userAgent?.startsWith('yarn')) {
    return 'yarn';
  } else if (userAgent?.startsWith('pnpm')) {
    return 'pnpm';
  } else if (userAgent?.startsWith('npm')) {
    return 'npm';
  } else if (userAgent?.startsWith('bun')) {
    return 'bun';
  }

  // Try availability
  if (isPackageManagerAvailable('yarn')) {
    return 'yarn';
  } else if (isPackageManagerAvailable('pnpm')) {
    return 'pnpm';
  } else if (isPackageManagerAvailable('bun')) {
    return 'bun';
  }

  return 'npm';
}

function isPackageManagerAvailable(manager: PackageManagerName): boolean {
  try {
    execSync(`${manager} --version`, { stdio: 'ignore' });
    return true;
  } catch {}
  return false;
}

export function formatRunCommand(manager: PackageManagerName, cmd: string) {
  switch (manager) {
    case 'pnpm':
      return `pnpm run ${cmd}`;
    case 'yarn':
      return `yarn ${cmd}`;
    case 'bun':
      return `bun run ${cmd}`;
    case 'npm':
    default:
      return `npm run ${cmd}`;
  }
}

export async function runPackageManager(
  manager: PackageManagerName,
  args: string[],
  options: Parameters<typeof spawnAsync>[2]
) {
  try {
    return await spawnAsync(manager, args, options);
  } catch (error) {
    if (manager !== 'pnpm' || (error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    return spawnAsync(
      'npm',
      ['exec', '--yes', '--package=pnpm@10.28.2', '--', 'pnpm', ...args],
      options
    );
  }
}

/** Install dependencies with the given package manager */
export async function installDependencies(
  packageManager: PackageManagerName,
  appPath: string,
  ...args: string[]
) {
  try {
    return await runPackageManager(packageManager, ['install', ...args], {
      cwd: appPath,
    });
  } catch (error: any) {
    throw new Error(
      `${packageManager} install exited with non-zero code: ${error?.status}\n\nError stack:\n${error?.stderr}`
    );
  }
}
