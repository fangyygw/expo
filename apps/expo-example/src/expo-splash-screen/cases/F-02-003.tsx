import * as SplashScreen from 'expo-splash-screen';
import type { SplashScreenOptions } from 'expo-splash-screen';
import { Platform } from 'react-native';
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
    const arrayCaseResult = Platform.OS === 'ios'
      ? (() => {
          SplashScreen.setOptions([] as unknown as SplashScreenOptions);
          return '[3/6] options=[] -> iOS Record 视为空配置，安全忽略';
        })()
      : expectSplashOptionsError('[3/6] options=[]', () => SplashScreen.setOptions([] as unknown as SplashScreenOptions));

    const results = [
      expectSplashOptionsError('[1/6] fade="true"', () => SplashScreen.setOptions({ fade: 'true' as unknown as boolean })),
      expectSplashOptionsError('[2/6] fade=1', () => SplashScreen.setOptions({ fade: 1 as unknown as boolean })),
      arrayCaseResult,
      expectSplashOptionsError('[4/6] options="invalid"', () => SplashScreen.setOptions('invalid' as unknown as SplashScreenOptions)),
      expectSplashOptionsError('[5/6] options=123', () => SplashScreen.setOptions(123 as unknown as SplashScreenOptions)),
      expectSplashOptionsError('[6/6] options=true', () => SplashScreen.setOptions(true as unknown as SplashScreenOptions)),
    ];

    results.push(`清理：已恢复默认选项 { duration: ${DEFAULT_SPLASH_OPTIONS.duration}, fade: ${String(DEFAULT_SPLASH_OPTIONS.fade)} }`);
    return results.join('\n');
  } finally {
    SplashScreen.setOptions(DEFAULT_SPLASH_OPTIONS);
  }
}

export default function SplashSetOptionsInvalidShapeCase() {
  return <SplashScreenCase spec={splashScreenCases['F-02-003']} execute={execute} />;
}
