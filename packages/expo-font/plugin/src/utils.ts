import fs from 'fs/promises';
import Module from 'node:module';
import path from 'path';

function isErrorWithCode(error: unknown, code: string) {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === code;
}

function resolveFontPath(p: string, projectRoot: string) {
  return Module.createRequire(path.join(projectRoot, 'package.json')).resolve(p);
}

export async function resolveFontPaths(fonts: string[], projectRoot: string) {
  const promises = fonts.map(async (p) => {
    let resolvedPath = path.resolve(projectRoot, p);
    let stat: Awaited<ReturnType<typeof fs.stat>>;

    try {
      stat = await fs.stat(resolvedPath);
    } catch (error) {
      if (!isErrorWithCode(error, 'ENOENT')) {
        throw error;
      }

      resolvedPath = resolveFontPath(p, projectRoot);
      stat = await fs.stat(resolvedPath);
    }

    if (stat.isDirectory()) {
      const dir = await fs.readdir(resolvedPath);
      return dir.map((file) => path.join(resolvedPath, file));
    }
    return [resolvedPath];
  });
  return (await Promise.all(promises))
    .flat()
    .filter(
      (p) => p.endsWith('.ttf') || p.endsWith('.otf') || p.endsWith('.woff') || p.endsWith('.woff2')
    );
}
