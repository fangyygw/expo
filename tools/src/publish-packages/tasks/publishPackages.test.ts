import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { it } from 'node:test';

import { checkEnvironmentTask } from './checkEnvironmentTask';
import { publishPackages } from './publishPackages';
import type { CommandOptions, Parcel } from '../types';

it(
  'keeps the upload checkpoint through login and skips completed packages after interruption',
  { skip: process.platform === 'win32' },
  async (t) => {
    assert.equal(checkEnvironmentTask.backupable, false);
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-publish-resume-'));
    const oldPath = process.env.PATH;
    t.after(() => {
      process.env.PATH = oldPath;
      fs.rmSync(root, { recursive: true, force: true });
    });
    // No registry calls. The local executable records each dry-run invocation.
    fs.writeFileSync(
      path.join(root, 'pnpm'),
      [
        '#!/bin/sh',
        'case "$*" in *--dry-run*) ;; *) exit 1 ;; esac',
        'basename "$PWD" >> ../calls',
      ].join('\n'),
      { mode: 0o755 }
    );
    process.env.PATH = root + path.delimiter + oldPath;
    const makeParcel = (name: string) => {
      const dir = path.join(root, name);
      fs.mkdirSync(dir);
      const packageJson = { name: '@expo-rnoh/' + name, version: '1.0.0-oh.1' };
      fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify(packageJson));
      return {
        pkg: { packageJson, path: dir, packageName: packageJson.name, isTemplate: () => false },
        state: { releaseVersion: packageJson.version },
      } as Parcel;
    };
    const parcels = ['one', 'two'].map(makeParcel);
    let checkpoint: Parcel['state'][];
    const options = {
      dry: true,
      tag: 'next',
      saveUploadProgress: async (items: Parcel[]) => {
        checkpoint = items.map((p) => ({ ...p.state }));
        if (!checkpoint[1].published) throw new Error('test interruption');
      },
    } as CommandOptions;
    const upload = async () => publishPackages.taskFunction!(parcels, options);
    await assert.rejects(upload(), /test interruption/);
    assert.equal(checkpoint![0].published, true);
    parcels.forEach((p, i) => {
      p.state = checkpoint![i];
    });
    await upload();
    assert.equal(fs.readFileSync(path.join(root, 'calls'), 'utf8'), 'one\ntwo\n');
    assert.ok(checkpoint!.every((item) => item.published));
  }
);
