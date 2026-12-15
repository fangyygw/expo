import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import prompts from 'prompts';

import { checkLocalSdk, findExpoProject, resolveModuleMode } from '../project';

jest.mock('prompts', () => jest.fn());

describe('Expo project detection', () => {
  let root: string;
  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'module-host-'));
  });
  afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

  it.each(['expo', '@expo-rnoh/expo', 'expo-modules-core'])('finds the closest %s app', (name) => {
    const app = path.join(root, 'app');
    const nested = path.join(app, 'modules', 'test');
    fs.mkdirSync(nested, { recursive: true });
    const pkg = JSON.stringify({ dependencies: { [name]: '*' } });
    for (const dir of [root, app, nested]) fs.writeFileSync(path.join(dir, 'package.json'), pkg);
    fs.writeFileSync(path.join(nested, 'expo-module.config.json'), '{}');
    expect(findExpoProject(nested)).toBe(app);
  });

  it('does not offer local modules in an unrelated npm package', () => {
    fs.writeFileSync(path.join(root, 'package.json'), '{"dependencies":{"react":"*"}}');
    expect(findExpoProject(root)).toBeNull();
  });
  it('stops at an independent workspace and still finds apps inside it', () => {
    const nested = path.join(root, 'workspace', 'app');
    fs.mkdirSync(nested, { recursive: true });
    const manifest = '{"dependencies":{"expo":"npm:@expo-rnoh/expo@>=57.0.34-oh.1 <57.0.34"}}';
    fs.writeFileSync(path.join(root, 'package.json'), manifest);
    fs.writeFileSync(path.join(root, 'workspace/pnpm-workspace.yaml'), "packages: ['app']");
    expect(findExpoProject(nested)).toBeNull();
    fs.writeFileSync(path.join(nested, 'package.json'), manifest);
    expect(findExpoProject(nested)).toBe(nested);
    expect(() => checkLocalSdk(nested)).not.toThrow();
  });
  it('detects an older Expo alias before writing a local module', () => {
    fs.writeFileSync(
      path.join(root, 'package.json'),
      '{"dependencies":{"expo":"npm:@expo-rnoh/expo@~56.0.0-oh.1"}}'
    );
    expect(() => checkLocalSdk(root)).toThrow(/ignore-compatibility-check/);
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      expect(() => checkLocalSdk(root, true)).not.toThrow();
      expect(warn).toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });
});

describe('local or standalone selection', () => {
  afterEach(() => jest.clearAllMocks());
  it.each(['local', 'standalone'])('honors the interactive %s choice', async (mode) => {
    jest.mocked(prompts).mockResolvedValueOnce({ mode });
    expect(await resolveModuleMode('/app', { local: false }, true)).toBe(mode === 'local');
    expect(prompts).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'select',
        choices: [
          expect.objectContaining({ value: 'local' }),
          expect.objectContaining({ value: 'standalone' }),
        ],
      }),
      expect.anything()
    );
  });
  it('respects explicit flags and non-interactive defaults without a prompt', async () => {
    expect(await resolveModuleMode('/app', { local: true }, true)).toBe(true);
    expect(await resolveModuleMode('/app', { local: false, standalone: true }, true)).toBe(false);
    expect(await resolveModuleMode('/app', { local: false }, false)).toBe(true);
    expect(await resolveModuleMode(null, { local: false }, true)).toBe(false);
    expect(prompts).not.toHaveBeenCalled();
  });
  it('rejects conflicting flags and missing local hosts', async () => {
    await expect(
      resolveModuleMode('/app', { local: true, standalone: true }, true)
    ).rejects.toThrow(/either/);
    await expect(resolveModuleMode(null, { local: true }, true)).rejects.toThrow(/Expo project/);
  });
});
