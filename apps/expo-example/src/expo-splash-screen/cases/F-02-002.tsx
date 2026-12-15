import * as SplashScreen from 'expo-splash-screen';
import { SplashScreenCase } from '../SplashScreenCase';
import { splashScreenCases } from '../config';
import {
  DEFAULT_SPLASH_OPTIONS,
  OVERFLOW_SPLASH_DURATION_MS,
  assertCondition,
  expectSplashOptionsError,
  getSplashNativeModule,
} from '../helpers';

export function execute() {
  assertCondition(getSplashNativeModule() !== null, '未检测到 ExpoSplashScreen 原生模块。');

  try {
    const results = [
      expectSplashOptionsError('duration=-1', () => SplashScreen.setOptions({ duration: -1 })),
      expectSplashOptionsError('duration=NaN', () => SplashScreen.setOptions({ duration: Number.NaN })),
      expectSplashOptionsError('duration=Infinity', () => SplashScreen.setOptions({ duration: Number.POSITIVE_INFINITY })),
      expectSplashOptionsError('duration=-Infinity', () => SplashScreen.setOptions({ duration: Number.NEGATIVE_INFINITY })),
      expectSplashOptionsError(
        `duration=${OVERFLOW_SPLASH_DURATION_MS}`,
        () => SplashScreen.setOptions({ duration: OVERFLOW_SPLASH_DURATION_MS })
      ),
      expectSplashOptionsError(
        'duration="400"',
        () => SplashScreen.setOptions({ duration: '400' as unknown as number })
      ),
    ];

    return results.join('\n');
  } finally {
    SplashScreen.setOptions(DEFAULT_SPLASH_OPTIONS);
  }
}

export default function SplashSetOptionsInvalidDurationCase() {
  return <SplashScreenCase spec={splashScreenCases['F-02-002']} execute={execute} />;
}
