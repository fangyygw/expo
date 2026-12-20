import * as SplashScreen from 'expo-splash-screen';
import type { SplashScreenOptions } from 'expo-splash-screen';
import { Platform } from 'react-native';
import { SplashScreenCase } from '../SplashScreenCase';
import { splashScreenCases } from '../config';
import {
  DEFAULT_SPLASH_OPTIONS,
  MAX_VALID_SPLASH_DURATION_MS,
  assertCondition,
  getSplashNativeModule,
} from '../helpers';

export function execute() {
  const nativeModule = getSplashNativeModule();
  assertCondition(nativeModule !== null, '未检测到 ExpoSplashScreen 原生模块。');

  const validCases: Array<{ label: string; invoke: () => void }> = [
    { label: 'setOptions({ duration: 600, fade: true })', invoke: () => SplashScreen.setOptions({ duration: 600, fade: true }) },
    { label: 'setOptions({ duration: 0, fade: false })', invoke: () => SplashScreen.setOptions({ duration: 0, fade: false }) },
    { label: 'setOptions({ duration: 250 })', invoke: () => SplashScreen.setOptions({ duration: 250 }) },
    { label: 'setOptions({ fade: false })', invoke: () => SplashScreen.setOptions({ fade: false }) },
    { label: 'setOptions({ duration: 0 })', invoke: () => SplashScreen.setOptions({ duration: 0 }) },
    {
      label: `setOptions({ duration: ${MAX_VALID_SPLASH_DURATION_MS}, fade: true })`,
      invoke: () => SplashScreen.setOptions({ duration: MAX_VALID_SPLASH_DURATION_MS, fade: true }),
    },
    { label: 'setOptions({})', invoke: () => SplashScreen.setOptions({}) },
  ];

  if (String(Platform.OS) === 'harmony') {
    validCases.push(
      { label: 'setOptions(undefined)', invoke: () => SplashScreen.setOptions(undefined as unknown as SplashScreenOptions) },
      { label: 'setOptions(null)', invoke: () => SplashScreen.setOptions(null as unknown as SplashScreenOptions) },
      {
        label: 'setOptions({ duration: null, fade: null })',
        invoke: () => SplashScreen.setOptions({
          duration: null as unknown as number,
          fade: null as unknown as boolean,
        }),
      }
    );
  }

  const logs: string[] = [];
  try {
    validCases.forEach((item, index) => {
      item.invoke();
      logs.push(`[${index + 1}/${validCases.length}] ${item.label} -> OK`);
    });
  } finally {
    SplashScreen.setOptions(DEFAULT_SPLASH_OPTIONS);
  }

  logs.push(`清理：已恢复默认选项 { duration: ${DEFAULT_SPLASH_OPTIONS.duration}, fade: ${String(DEFAULT_SPLASH_OPTIONS.fade)} }`);
  return logs.join('\n');
}

export default function SplashSetOptionsValidCase() {
  return <SplashScreenCase spec={splashScreenCases['F-02-001']} execute={execute} />;
}
