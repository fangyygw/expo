import React from 'react';
import { Appearance } from 'react-native';

import { Material3Color, Material3DynamicColor } from '../color/materialColor.harmony';
import { getRoutes } from '../getRoutes';
import { Head as HarmonyHead } from '../head/ExpoHead.harmony';
import { getPlatformFromFilePath, VALID_PLATFORMS } from '../matchers';
import type { RequireContext } from '../types';

function createMockContext(files: Record<string, unknown>): RequireContext {
  const keys = Object.keys(files);
  const ctx = ((id: string) => files[id]) as RequireContext;
  ctx.keys = () => keys;
  ctx.resolve = (id: string) => id;
  ctx.id = 'mock-ctx';
  return ctx;
}

describe('HarmonyOS adaptation', () => {
  it('recognizes .harmony platform route extension', () => {
    expect(VALID_PLATFORMS.has('harmony')).toBe(true);
    expect(getPlatformFromFilePath('./home.harmony.tsx')).toBe('harmony');
    expect(getPlatformFromFilePath('./(tabs)/profile.harmony.js')).toBe('harmony');
  });

  it('selects .harmony route on harmony platform and ignores it on iOS/Android', () => {
    const ctx = createMockContext({
      './index.tsx': { default: () => null },
      './index.native.tsx': { default: () => null },
      './index.harmony.tsx': { default: () => null },
    });

    const harmonyTree = getRoutes(ctx, { platform: 'harmony', platformRoutes: true });
    expect(harmonyTree?.children[0]?.contextKey).toBe('./index.harmony.tsx');

    const iosTree = getRoutes(ctx, { platform: 'ios', platformRoutes: true });
    expect(iosTree?.children[0]?.contextKey).toBe('./index.native.tsx');

    const androidTree = getRoutes(ctx, { platform: 'android', platformRoutes: true });
    expect(androidTree?.children[0]?.contextKey).toBe('./index.native.tsx');
  });

  it('provides safe no-op Head on HarmonyOS without Web DOM dependency', () => {
    expect(HarmonyHead({ children: null })).toBeNull();
    expect(HarmonyHead.Provider).toBe(React.Fragment);
  });

  it('resolves Material3 static and dynamic fallback colors across light/dark schemes', () => {
    const schemeSpy = jest.spyOn(Appearance, 'getColorScheme');

    schemeSpy.mockReturnValue('light');
    const lightPrimary = Material3Color('primary');
    const lightContainer = Material3DynamicColor('surfaceContainerHighest');
    const lightBg = Material3Color('background');

    schemeSpy.mockReturnValue('dark');
    const darkPrimary = Material3Color('primary');
    const darkContainer = Material3DynamicColor('surfaceContainerHighest');
    const darkBg = Material3Color('background');

    expect(lightPrimary).toMatch(/^#[0-9a-fA-F]{6}$/);
    expect(darkPrimary).toMatch(/^#[0-9a-fA-F]{6}$/);
    expect(lightPrimary).not.toBe(darkPrimary);
    expect(lightContainer).not.toBe(darkContainer);
    expect(lightBg).not.toBe(darkBg);
    expect(Material3Color('nonExistentColor')).toBeNull();

    schemeSpy.mockRestore();
  });
});
