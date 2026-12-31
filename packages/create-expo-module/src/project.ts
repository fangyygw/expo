import fs from 'node:fs';
import path from 'node:path';
import prompts from 'prompts';

import type { CommandOptions } from './types';

export function findInstalledFile(startDir: string, relativePackageFile: string): string | null {
  for (let dir = path.resolve(startDir); ; dir = path.dirname(dir)) {
    const candidate = path.join(dir, 'node_modules', relativePackageFile);
    if (fs.existsSync(candidate)) {
      return candidate;
    }
    if (dir === path.dirname(dir)) {
      return null;
    }
  }
}

export function checkLocalSdk(root: string | null, ignore = false) {
  if (!root) return;
  const file = path.join(root, 'package.json');
  const app = JSON.parse(fs.readFileSync(file, 'utf8'));
  const deps = { ...app.devDependencies, ...app.dependencies };
  const name = deps.expo ? 'expo' : '@expo-rnoh/expo';
  let version = deps[name];
  if (!version) return;
  // Walk host node_modules directly instead of createRequire.resolve so NODE_PATH
  // (set by pnpm/npx/dlx) cannot mask an older host app's declared SDK version.
  const installed = findInstalledFile(root, path.join(name, 'package.json'));
  if (installed) {
    version = JSON.parse(fs.readFileSync(installed, 'utf8')).version;
  }
  const major = Number(/^(?:npm:@expo-rnoh\/expo@)?[\^~>= ]*(\d+)\./.exec(version)?.[1]);
  if (major < 57) {
    const message = 'This template targets Expo SDK 57. The project uses SDK ' + major + '.';
    if (!ignore) throw new Error(message + ' Use --ignore-compatibility-check to proceed.');
    console.warn(message + ' Skipping the compatibility check.');
  }
}

export function findExpoProject(cwd: string): string | null {
  for (let dir = path.resolve(cwd); ; dir = path.dirname(dir)) {
    const file = path.join(dir, 'package.json');
    if (fs.existsSync(file) && !fs.existsSync(path.join(dir, 'expo-module.config.json'))) {
      const pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
      const deps = { ...pkg.devDependencies, ...pkg.dependencies };
      if (
        deps.expo ||
        deps['@expo-rnoh/expo'] ||
        deps['expo-modules-core'] ||
        (deps['react-native'] &&
          (pkg.expo ||
            ['app.json', 'app.config.ts', 'app.config.js'].some((name) =>
              fs.existsSync(path.join(dir, name))
            )))
      ) {
        return dir;
      }
      if (pkg.workspaces) return null;
    }
    // Do not mistake an enclosing app for the host of an independent workspace.
    if (
      dir === path.dirname(dir) ||
      fs.existsSync(path.join(dir, 'pnpm-workspace.yaml')) ||
      fs.existsSync(path.join(dir, '.git'))
    )
      return null;
  }
}

export async function resolveModuleMode(
  project: string | null,
  options: Pick<CommandOptions, 'local' | 'standalone'>,
  interactive: boolean
): Promise<boolean> {
  if (options.local && options.standalone)
    throw new Error('Choose either --local or --standalone.');
  if (options.standalone) return false;
  if (!project) {
    if (options.local) throw new Error('Run --local from an Expo project or use --standalone.');
    return false;
  }
  if (options.local || !interactive) return true;
  const { mode } = await prompts(
    {
      type: 'select',
      name: 'mode',
      message: 'Detected Expo project ' + project + '. Which type of module do you want to create?',
      choices: [
        { title: 'Local module', value: 'local', description: 'Use inside this Expo app' },
        {
          title: 'Standalone module',
          value: 'standalone',
          description: 'Create an independent npm library',
        },
      ],
      initial: 0,
    },
    { onCancel: () => process.exit(0) }
  );
  return mode === 'local';
}
