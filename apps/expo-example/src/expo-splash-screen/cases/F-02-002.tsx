import * as SplashScreen from 'expo-splash-screen';
import { Platform } from 'react-native';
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
    const results: string[] = [];
    if (String(Platform.OS) === 'harmony') {
      results.push(
        expectSplashOptionsError('[1/6] duration=-1', () => SplashScreen.setOptions({ duration: -1 })),
        expectSplashOptionsError('[2/6] duration=NaN', () => SplashScreen.setOptions({ duration: Number.NaN })),
        expectSplashOptionsError('[3/6] duration=Infinity', () => SplashScreen.setOptions({ duration: Number.POSITIVE_INFINITY })),
        expectSplashOptionsError('[4/6] duration=-Infinity', () => SplashScreen.setOptions({ duration: Number.NEGATIVE_INFINITY })),
        expectSplashOptionsError(
          `[5/6] duration=${OVERFLOW_SPLASH_DURATION_MS}`,
          () => SplashScreen.setOptions({ duration: OVERFLOW_SPLASH_DURATION_MS })
        )
      );
    }
    results.push(
      expectSplashOptionsError(
        '[6/6] duration="400"',
        () => SplashScreen.setOptions({ duration: '400' as unknown as number })
      )
    );

    results.push(`清理：已恢复默认选项 { duration: ${DEFAULT_SPLASH_OPTIONS.duration}, fade: ${String(DEFAULT_SPLASH_OPTIONS.fade)} }`);
    return results.join('\n');
  } finally {
    SplashScreen.setOptions(DEFAULT_SPLASH_OPTIONS);
  }
}

export default function SplashSetOptionsInvalidDurationCase() {
  return <SplashScreenCase spec={splashScreenCases['F-02-002']} execute={execute} />;
}
