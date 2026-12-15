import spawnAsync from '@expo/spawn-async';
import path from 'node:path';

// Resolve relative to this CLI, even when the app has an older copy of the SDK installed.
export async function executeHarmony(
  projectRoot: string,
  command: 'run' | 'build' | 'prepare' | 'module' | 'prebuild',
  flags: string[]
) {
  await spawnAsync(process.execPath, [path.join(__dirname, 'cli.cjs'), command, ...flags], {
    cwd: projectRoot,
    stdio: 'inherit',
  });
}
