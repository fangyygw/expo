import assert from 'node:assert/strict';
import path from 'node:path';
import { it } from 'node:test';

import { isBabelTypesAlignment, isCompletedBuildOutput } from './checkRepositoryStatus';
import type { Parcel } from '../types';

it('only accepts the Babel parser types already used by the locked core types on retry', () => {
  const locked = [
    'snapshots:',
    "  '@babel/parser@7.29.2':",
    '    dependencies:',
    "      '@babel/types': 7.29.18",
    "  '@types/babel__core@7.20.5':",
    '    dependencies:',
    "      '@babel/parser': 7.29.2",
    "      '@babel/types': 7.29.0",
    '',
  ].join('\n');
  const aligned = locked.replace('7.29.18', '7.29.0');
  assert.ok(isBabelTypesAlignment(locked, aligned));
  assert.ok(!isBabelTypesAlignment(locked, locked.replace('7.29.18', '7.29.1')));
  assert.ok(!isBabelTypesAlignment(locked, aligned + 'extra: 1\n'));
  assert.ok(!isBabelTypesAlignment(locked, aligned.replace('7.29.2', '7.29.3')));
  assert.ok(!isBabelTypesAlignment(aligned, locked));
});

it('recognizes generated files only under the build folder of a completed package', () => {
  const packages = ['done', 'pending'].map(
    (name) =>
      ({
        pkg: { path: path.resolve(name) },
        state: { published: name === 'done' },
      }) as Parcel
  );
  for (const name of ['index.d.ts', 'index.d.ts.map', 'fork/index.js.map']) {
    assert.ok(isCompletedBuildOutput(path.resolve('done/build', name), packages));
  }
  for (const file of [
    'pending/build/index.d.ts',
    'done/src/x.js',
    'done/build-other/x.js',
    'done/package.json',
    'done/build/package.json',
  ]) {
    assert.ok(!isCompletedBuildOutput(path.resolve(file), packages));
  }
});
