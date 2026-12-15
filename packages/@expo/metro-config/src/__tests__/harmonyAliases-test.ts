import fs from 'fs';
import os from 'os';
import path from 'path';

import { getHarmonyAliases } from '../harmonyResolver';

jest.unmock('fs');
jest.unmock('os');

it('resolves private manifests in pnpm and hoisted packages without redirecting unrelated aliases', () => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'expo-harmony-alias-')));
  const app = path.join(root, 'apps', 'demo');
  try {
    const real = path.join(app, 'node_modules/.pnpm/store/node_modules/@expo-rnoh/hidden');
    fs.mkdirSync(real, { recursive: true });
    fs.writeFileSync(
      path.join(real, 'package.json'),
      JSON.stringify({
        name: '@expo-rnoh/hidden',
        exports: { './asset': './asset.js' },
        harmony: { alias: 'hidden' },
      })
    );
    fs.symlinkSync(real, path.join(app, 'node_modules/hidden'), 'junction');
    const shared = path.join(root, 'node_modules/@demo/shared');
    fs.mkdirSync(shared, { recursive: true });
    fs.writeFileSync(
      path.join(shared, 'package.json'),
      JSON.stringify({
        name: '@expo-rnoh/shared',
        exports: { '.': './index.js' },
        harmony: { alias: '@demo/shared' },
      })
    );
    fs.symlinkSync(real, path.join(app, 'node_modules/wrong'), 'junction');
    expect(getHarmonyAliases(app, ['hidden', '@demo/shared', 'wrong', 'no-install'])).toEqual({
      '@expo-rnoh/hidden': real,
      '@expo-rnoh/shared': shared,
    });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
