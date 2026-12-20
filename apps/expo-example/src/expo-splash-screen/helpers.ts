import { requireOptionalNativeModule } from 'expo-modules-core';
import type { SplashScreenOptions } from 'expo-splash-screen';
import { Platform } from 'react-native';

export type HarmonySplashScreenNativeModule = {
  setOptions?: (options?: SplashScreenOptions | null) => void;
  hide?: () => void;
  hideAsync?: () => Promise<void>;
  preventAutoHideAsync?: () => Promise<boolean>;
  internalPreventAutoHideAsync?: () => Promise<void>;
  internalMaybeHideAsync?: () => Promise<void>;
};

export const DEFAULT_SPLASH_OPTIONS: Required<SplashScreenOptions> = {
  duration: 400,
  fade: true,
};

export const MAX_VALID_SPLASH_DURATION_MS = 2147483547;
export const OVERFLOW_SPLASH_DURATION_MS = 2147483647;

export function getSplashNativeModule(): HarmonySplashScreenNativeModule | null {
  return requireOptionalNativeModule<HarmonySplashScreenNativeModule>('ExpoSplashScreen');
}

export function assertCondition(condition: boolean, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

export function expectSplashOptionsError(label: string, invoke: () => void): string {
  try {
    invoke();
  } catch (error) {
    const code = (error as { code?: string } | null)?.code;
    if (code === 'ERR_SPLASH_SCREEN_OPTIONS') {
      return `${label} -> ${code}`;
    }
    if (String(Platform.OS) !== 'harmony' && error instanceof Error) {
      return `${label} -> ${code ?? error.name}`;
    }
    throw new Error(`${label}：预期 ERR_SPLASH_SCREEN_OPTIONS，实际 ${code ?? String(error)}`);
  }
  throw new Error(`${label}：预期 ERR_SPLASH_SCREEN_OPTIONS，但调用未抛出异常。`);
}
