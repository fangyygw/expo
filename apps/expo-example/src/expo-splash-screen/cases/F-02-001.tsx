import * as SplashScreen from 'expo-splash-screen';
import type { SplashScreenOptions } from 'expo-splash-screen';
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
    { label: '完整(600,true)', invoke: () => SplashScreen.setOptions({ duration: 600, fade: true }) },
    { label: '无动画(0,false)', invoke: () => SplashScreen.setOptions({ duration: 0, fade: false }) },
    { label: '仅duration(250)', invoke: () => SplashScreen.setOptions({ duration: 250 }) },
    { label: '仅fade(false)', invoke: () => SplashScreen.setOptions({ fade: false }) },
    { label: '边界0ms', invoke: () => SplashScreen.setOptions({ duration: 0 }) },
    { label: '边界上限ms', invoke: () => SplashScreen.setOptions({ duration: MAX_VALID_SPLASH_DURATION_MS, fade: true }) },
    { label: '空对象{}', invoke: () => SplashScreen.setOptions({}) },
    { label: 'undefined缺省', invoke: () => SplashScreen.setOptions(undefined as unknown as SplashScreenOptions) },
    { label: 'null缺省', invoke: () => SplashScreen.setOptions(null as unknown as SplashScreenOptions) },
    {
      label: '字段null缺省',
      invoke: () => SplashScreen.setOptions({
        duration: null as unknown as number,
        fade: null as unknown as boolean,
      }),
    },
  ];

  try {
    for (const item of validCases) {
      item.invoke();
    }
  } finally {
    SplashScreen.setOptions(DEFAULT_SPLASH_OPTIONS);
  }

  return `通过 ${validCases.length} 组有效配置：${validCases.map(item => item.label).join('、')}；已恢复默认选项`;
}

export default function SplashSetOptionsValidCase() {
  return <SplashScreenCase spec={splashScreenCases['F-02-001']} execute={execute} />;
}
