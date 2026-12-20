import * as SplashScreen from 'expo-splash-screen';
import { SplashScreenCase } from '../SplashScreenCase';
import { splashScreenCases } from '../config';
import { assertCondition, getSplashNativeModule } from '../helpers';

export function execute() {
  const logs: string[] = [];
  const nativeModule = getSplashNativeModule();
  assertCondition(nativeModule !== null, '未检测到 ExpoSplashScreen 原生模块。');
  logs.push('[1/3] 原生模块检查：ExpoSplashScreen 已注册');

  const jsExports = [
    ['preventAutoHideAsync', SplashScreen.preventAutoHideAsync],
    ['hide', SplashScreen.hide],
    ['hideAsync', SplashScreen.hideAsync],
    ['setOptions', SplashScreen.setOptions],
  ] as const;

  for (const [name, fn] of jsExports) {
    assertCondition(typeof fn === 'function', `公开 JS API SplashScreen.${name} 不是函数。`);
  }
  logs.push(
    `[2/3] 公开 JS API（${jsExports.length}/4）：${jsExports.map(([name]) => `${name}=function`).join('，')}`
  );

  const nativeExports = [
    ['setOptions', nativeModule.setOptions],
    ['hide', nativeModule.hide],
    ['hideAsync', nativeModule.hideAsync],
    ['preventAutoHideAsync', nativeModule.preventAutoHideAsync],
  ] as const;

  for (const [name, fn] of nativeExports) {
    assertCondition(typeof fn === 'function', `原生绑定 ExpoSplashScreen.${name} 不是函数。`);
  }
  logs.push(
    `[3/3] 原生绑定方法（${nativeExports.length}/4）：${nativeExports.map(([name]) => `${name}=function`).join('，')}`
  );

  return logs.join('\n');
}

export default function SplashModuleExportCase() {
  return <SplashScreenCase spec={splashScreenCases['F-01-001']} execute={execute} />;
}
