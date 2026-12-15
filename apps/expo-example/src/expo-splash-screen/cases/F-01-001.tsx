import * as SplashScreen from 'expo-splash-screen';
import { SplashScreenCase } from '../SplashScreenCase';
import { splashScreenCases } from '../config';
import { assertCondition, getSplashNativeModule } from '../helpers';

export function execute() {
  const nativeModule = getSplashNativeModule();
  assertCondition(nativeModule !== null, '未检测到 ExpoSplashScreen 原生模块。');

  const jsExports = [
    ['preventAutoHideAsync', SplashScreen.preventAutoHideAsync],
    ['hide', SplashScreen.hide],
    ['hideAsync', SplashScreen.hideAsync],
    ['setOptions', SplashScreen.setOptions],
  ] as const;

  for (const [name, fn] of jsExports) {
    assertCondition(typeof fn === 'function', `JS 导出 SplashScreen.${name} 不是函数。`);
  }

  const nativeExports = [
    ['setOptions', nativeModule.setOptions],
    ['hide', nativeModule.hide],
    ['hideAsync', nativeModule.hideAsync],
    ['preventAutoHideAsync', nativeModule.preventAutoHideAsync],
    ['internalPreventAutoHideAsync', nativeModule.internalPreventAutoHideAsync],
    ['internalMaybeHideAsync', nativeModule.internalMaybeHideAsync],
  ] as const;

  for (const [name, fn] of nativeExports) {
    assertCondition(typeof fn === 'function', `原生导出 ExpoSplashScreen.${name} 不是函数。`);
  }

  return `JS 导出 ${jsExports.length} 项、原生导出 ${nativeExports.length} 项全部就绪`;
}

export default function SplashModuleExportCase() {
  return <SplashScreenCase spec={splashScreenCases['F-01-001']} execute={execute} />;
}
