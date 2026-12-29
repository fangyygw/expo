import { compileModsAsync } from 'expo/config-plugins';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

import withSQLite, { applyHarmonySQLiteCMakeFlags } from '../../../app.plugin.js';

const SAMPLE_CMAKE = `cmake_minimum_required(VERSION 3.16)
project(expo_harmony)

if(EXPO_WITH_SQLITE)
add_library(expo_sqlite_engine STATIC sqlite3.c)
target_compile_definitions(expo_sqlite_engine PUBLIC SQLITE_ENABLE_SESSION SQLITE_ENABLE_PREUPDATE_HOOK SQLITE_ENABLE_FTS4 SQLITE_ENABLE_FTS3_PARENTHESIS SQLITE_ENABLE_FTS5 SQLITE_ENABLE_RTREE SQLITE_ENABLE_BYTECODE_VTAB=1 SQLITE_ENABLE_MATH_FUNCTIONS=1 SQLITE_TEMP_STORE=2)
target_sources(rnoh_app PRIVATE ExpoSQLite.cpp)
target_compile_definitions(rnoh_app PRIVATE EXPO_SQLITE)
target_link_libraries(rnoh_app PRIVATE expo_sqlite_engine)
endif()
`;

describe('withSQLite (HarmonyOS)', () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'expo-sqlite-harmony-test-'));
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  async function setupHarmonyProject() {
    const harmonyRoot = path.join(tempRoot, 'harmony');
    const moduleJsonPath = path.join(harmonyRoot, 'entry/src/main/module.json5');
    const cmakePath = path.join(harmonyRoot, 'entry/src/main/cpp/CMakeLists.txt');
    await fs.mkdir(path.dirname(moduleJsonPath), { recursive: true });
    await fs.mkdir(path.dirname(cmakePath), { recursive: true });
    await fs.writeFile(
      moduleJsonPath,
      JSON.stringify({
        module: {
          name: 'entry',
          requestPermissions: [],
        },
      }),
      'utf8'
    );
    await fs.writeFile(cmakePath, SAMPLE_CMAKE, 'utf8');
    return { harmonyRoot, moduleJsonPath, cmakePath };
  }

  it('adds INTERNET permission when useLibSQL is enabled', async () => {
    const { harmonyRoot, moduleJsonPath } = await setupHarmonyProject();

    const config = withSQLite({ name: 'test', slug: 'test' }, { useLibSQL: true });
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const moduleJson = JSON.parse(await fs.readFile(moduleJsonPath, 'utf8'));
    const names = moduleJson.module.requestPermissions.map((p: { name: string }) => p.name);
    expect(names).toContain('ohos.permission.INTERNET');
  });

  it('updates FTS definitions and customBuildFlags idempotently in Harmony CMakeLists.txt', async () => {
    const { harmonyRoot, cmakePath } = await setupHarmonyProject();

    const config = withSQLite(
      { name: 'test', slug: 'test' },
      {
        enableFTS: true,
        harmony: {
          enableFTS: false,
          customBuildFlags: '-DSQLITE_ENABLE_DBSTAT_VTAB=1 -DSQLITE_ENABLE_SNAPSHOT=1',
        },
      }
    );

    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    const firstPass = await fs.readFile(cmakePath, 'utf8');
    expect(firstPass).not.toContain('SQLITE_ENABLE_FTS5');
    expect(firstPass).toContain(
      'target_compile_options(expo_sqlite_engine PRIVATE -DSQLITE_ENABLE_DBSTAT_VTAB=1 -DSQLITE_ENABLE_SNAPSHOT=1)'
    );

    // Running again should remain idempotent (no duplicated plugin block)
    const secondPass = applyHarmonySQLiteCMakeFlags(firstPass, {
      enableFTS: false,
      customBuildFlags: '-DSQLITE_ENABLE_DBSTAT_VTAB=1 -DSQLITE_ENABLE_SNAPSHOT=1',
    });
    expect(secondPass.match(/expo-sqlite-plugin-start/g)?.length).toBe(1);
  });

  it('enables FTS4/FTS3_PARENTHESIS/FTS5 when enableFTS is true', () => {
    const disabled = applyHarmonySQLiteCMakeFlags(SAMPLE_CMAKE, { enableFTS: false });
    expect(disabled).not.toContain('SQLITE_ENABLE_FTS5');

    const reenabled = applyHarmonySQLiteCMakeFlags(disabled, { enableFTS: true });
    expect(reenabled).toContain('SQLITE_ENABLE_FTS4');
    expect(reenabled).toContain('SQLITE_ENABLE_FTS3_PARENTHESIS');
    expect(reenabled).toContain('SQLITE_ENABLE_FTS5');
  });

  it('rejects unsafe customBuildFlags tokens', () => {
    expect(() =>
      applyHarmonySQLiteCMakeFlags(SAMPLE_CMAKE, {
        customBuildFlags: '-DSQLITE_OK=1;rm -rf /',
      })
    ).toThrow(/Invalid expo-sqlite customBuildFlags token/);
  });

  it('removes stale customBuildFlags block when omitted in a subsequent run', async () => {
    const { harmonyRoot, cmakePath } = await setupHarmonyProject();

    const withFlags = withSQLite(
      { name: 'test', slug: 'test' },
      { customBuildFlags: '-DSQLITE_ENABLE_DBSTAT_VTAB=1' }
    );
    await compileModsAsync(withFlags, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });
    expect(await fs.readFile(cmakePath, 'utf8')).toContain('expo-sqlite-plugin-start');

    const withoutFlags = withSQLite({ name: 'test', slug: 'test' }, {});
    await compileModsAsync(withoutFlags, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });
    const cleaned = await fs.readFile(cmakePath, 'utf8');
    expect(cleaned).not.toContain('expo-sqlite-plugin-start');
    expect(cleaned).not.toContain('SQLITE_ENABLE_DBSTAT_VTAB=1');
  });

  it('warns on unsupported Harmony options without breaking prebuild', async () => {
    const { harmonyRoot } = await setupHarmonyProject();
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

    const config = withSQLite(
      { name: 'test', slug: 'test' },
      {
        useSQLCipher: true,
        withSQLiteVecExtension: true,
      }
    );
    await compileModsAsync(config, {
      projectRoot: tempRoot,
      harmonyProjectRoot: harmonyRoot,
      platforms: ['harmony'],
    });

    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('useSQLCipher'));
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('withSQLiteVecExtension'));
  });
});
