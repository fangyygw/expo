import { isRunningInExpoGo } from 'expo';
import { Platform, CodedError, requireOptionalNativeModule } from 'expo-modules-core';

import type { SplashScreenNativeModule, SplashScreenOptions } from './SplashScreen.types';

const SplashModule = requireOptionalNativeModule<SplashScreenNativeModule>('ExpoSplashScreen');

export function setOptions(options: SplashScreenOptions) {
  if (!SplashModule) {
    return;
  }

  if (isRunningInExpoGo()) {
    console.warn(
      "'Splashscreen.setOptions' cannot be used in Expo Go. To customize the splash screen, you can use development builds."
    );
    return;
  }

  // JSON transport converts NaN and Infinity to null, which is a valid default.
  if (
    String(Platform.OS) === 'harmony' &&
    options?.duration != null &&
    !Number.isFinite(options.duration)
  ) {
    throw new CodedError('ERR_SPLASH_SCREEN_OPTIONS', 'Expected a finite duration');
  }
  SplashModule.setOptions(options);
}

export function hide() {
  if (!SplashModule) {
    return;
  }

  SplashModule.hide();
}

export async function hideAsync(): Promise<void> {
  hide();
}

export async function preventAutoHideAsync() {
  if (!SplashModule) {
    return;
  }

  return SplashModule.preventAutoHideAsync();
}
