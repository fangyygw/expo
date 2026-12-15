import * as SplashScreen from 'expo-splash-screen';
import type { SplashScreenOptions } from 'expo-splash-screen';
import { SplashScreenCase } from '../SplashScreenCase';
import { splashScreenCases } from '../config';
import {
  DEFAULT_SPLASH_OPTIONS,
  assertCondition,
  expectSplashOptionsError,
  getSplashNativeModule,
} from '../helpers';

export function execute() {
  assertCondition(getSplashNativeModule() !== null, '未检测到 ExpoSplashScreen 原生模块。');

  try {
    const results = [
      expectSplashOptionsError('fade="true"', () => SplashScreen.setOptions({ fade: 'true' as unknown as boolean })),
      expectSplashOptionsError('fade=1', () => SplashScreen.setOptions({ fade: 1 as unknown as boolean })),
      expectSplashOptionsError('options=[]', () => SplashScreen.setOptions([] as unknown as SplashScreenOptions)),
      expectSplashOptionsError('options="invalid"', () => SplashScreen.setOptions('invalid' as unknown as SplashScreenOptions)),
      expectSplashOptionsError('options=123', () => SplashScreen.setOptions(123 as unknown as SplashScreenOptions)),
      expectSplashOptionsError('options=true', () => SplashScreen.setOptions(true as unknown as SplashScreenOptions)),
    ];

    return results.join('\n');
  } finally {
    SplashScreen.setOptions(DEFAULT_SPLASH_OPTIONS);
  }
}

export default function SplashSetOptionsInvalidShapeCase() {
  return <SplashScreenCase spec={splashScreenCases['F-02-003']} execute={execute} />;
}
