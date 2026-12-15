import chalk from 'chalk';
import fs from 'node:fs/promises';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';

import { EXPO_DIR } from '../../Constants';
import Git from '../../Git';
import logger from '../../Logger';
import { Task } from '../../TasksRunner';
import { CommandOptions, Parcel, TaskArgs } from '../types';

const { cyan, blue } = chalk;

/**
 * Checks whether the current branch is correct and working dir is not dirty.
 */
export const checkRepositoryStatus = new Task<TaskArgs>(
  {
    name: 'checkRepositoryStatus',
    required: true,
    backupable: false,
  },
  async (parcels: Parcel[], options: CommandOptions): Promise<void | symbol> => {
    if (options.skipRepoChecks) {
      return;
    }
    logger.info(`\n🕵️‍♂️ Checking repository status...`);

    const currentBranch = await Git.getCurrentBranchNameAsync();
    const trackingBranch = await Git.getTrackingBranchNameAsync();

    // Check whether it's allowed to publish from the current branch.
    if (!(await checkBranchNameAsync(currentBranch))) {
      return Task.STOP;
    }

    // If tracking branch is set, then we must ensure it is still up-to-date with it.
    if (trackingBranch) {
      await Git.fetchAsync();

      const stats = await Git.compareBranchesAsync(currentBranch, trackingBranch);

      if (stats.ahead + stats.behind > 0) {
        logger.error(
          `🚫 Your local branch ${cyan(currentBranch)} is out of sync with remote branch.`
        );
        return Task.STOP;
      }
    }
    if (options.retry && options.resumeUploadHead) {
      await validatePreparedUpload(parcels, options.resumeUploadHead);
    } else if (await Git.hasUnstagedChangesAsync()) {
      logger.error(`🚫 Repository contains unstaged changes, please make sure to have it clear.`);
      logger.error(`🚫 If you want to include them, they must be committed.`);
      return Task.STOP;
    }
  }
);

// Babel's ParseResult and File must use the same AST declarations. Permit only
// a re-link to the exact types already locked for babel__core. Do not accept
// changes to package versions, integrity hashes or other dependency edges.
export function isBabelTypesAlignment(original: string, current: string): boolean {
  const core = original.match(
    /^  '@types\/babel__core@[\d.]+':\n    dependencies:\n      '@babel\/parser': ([\d.]+)\n      '@babel\/types': ([\d.]+)$/m
  );
  if (!core || original === current) return false;
  const [, parser, types] = core;
  const header = `  '@babel/parser@${parser}':\n    dependencies:\n      '@babel/types': `;
  const start = original.indexOf(header);
  if (start < 0) return false;
  const value = start + header.length;
  const end = original.indexOf('\n', value);
  return end > value && current === original.slice(0, value) + types + original.slice(end);
}

// A completed package can have generated declarations and source maps from
// prepublishOnly. It will not be uploaded again. Keep checking its sources.
export function isCompletedBuildOutput(file: string, parcels: Parcel[]): boolean {
  return parcels.some(
    ({ pkg, state }) =>
      state.published &&
      file.startsWith(path.join(pkg.path, 'build') + path.sep) &&
      /\.(?:js|d\.ts|map)$/.test(file)
  );
}

export async function validatePreparedUpload(parcels: Parcel[], head: string) {
  if (!parcels.length || head !== (await Git.getHeadCommitHashAsync())) {
    throw new Error('The publish checkpoint does not match HEAD.');
  }
  const selected = new Map(parcels.map(({ pkg, state }) => [pkg.path, state.releaseVersion]));
  const { stdout } = await Git.runAsync(['diff', '--no-renames', '--name-only', '-z', head, '--']);
  for (const file of stdout.split('\0').filter(Boolean)) {
    // expotools is private and never included in the SDK packages.
    if (file.startsWith('tools/src/')) continue;
    const absolute = path.join(EXPO_DIR, file);
    if (isCompletedBuildOutput(absolute, parcels)) continue;
    if (file === 'pnpm-lock.yaml') {
      const saved = await Git.runAsync(['show', head + ':' + file], {
        maxBuffer: 16 * 1024 * 1024,
      });
      if (isBabelTypesAlignment(saved.stdout, await fs.readFile(absolute, 'utf8'))) continue;
    }
    const version = selected.get(path.dirname(absolute));
    const unexpected = new Error('Unexpected change during publish retry: ' + file);
    if (!version || !['expo-module.config.json', 'package.json'].includes(path.basename(file))) {
      throw unexpected;
    }
    const original = JSON.parse((await Git.runAsync(['show', head + ':' + file])).stdout);
    const current = JSON.parse(await fs.readFile(absolute, 'utf8'));
    if (path.basename(file) === 'package.json') {
      if (current.gitHead !== head) throw unexpected;
      delete current.gitHead;
    } else {
      const pub = current.android?.publication;
      if (
        pub?.repository !== 'local-maven-repo' ||
        pub.version !== version ||
        !/^[\w.-]+$/.test(pub.groupId) ||
        !/^[\w.-]+$/.test(pub.artifactId)
      )
        throw unexpected;
      const aar = path.join(
        path.dirname(absolute),
        pub.repository,
        ...pub.groupId.split('.'),
        pub.artifactId,
        version,
        pub.artifactId + '-' + version + '.aar'
      );
      if (!(await fs.stat(aar)).isFile()) throw unexpected;
      delete current.android.publication;
      if (!original.android && !Object.keys(current.android).length) delete current.android;
    }
    if (!isDeepStrictEqual(current, original)) throw unexpected;
  }
}

/**
 * Checks whether the command is run on main branch or package side-branch.
 * Otherwise, it prompts to confirm that you know what you're doing.
 * On CI it returns `true` only if run on `main` branch.
 */
async function checkBranchNameAsync(branchName: string) {
  if (process.env.CI) {
    // CI is allowed to publish only from main.
    return branchName === 'main';
  }

  // Publishes can be run on `main` or package's side-branches like `expo-package/1.x.x`
  if (branchName === 'main' || /^[\w\-@]+\/\d+\.(x\.x|\d+\.x)$/.test(branchName)) {
    return true;
  }

  logger.warn('💡', `You are publishing from the ${blue(branchName)}.`);

  // Insert any validation here if needed in the future.
  logger.log();
  return true;
}
