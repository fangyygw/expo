import * as SplashScreen from 'expo-splash-screen';
import { SplashScreenCase } from '../SplashScreenCase';
import { splashScreenCases } from '../config';
import { assertCondition, getSplashNativeModule } from '../helpers';

export async function execute() {
  assertCondition(getSplashNativeModule() !== null, '未检测到 ExpoSplashScreen 原生模块。');

  const first = await SplashScreen.preventAutoHideAsync();
  assertCondition(first === true, `首次调用预期返回 true，实际 ${String(first)}。`);

  const second = await SplashScreen.preventAutoHideAsync();
  assertCondition(second === true, `二次调用预期返回 true，实际 ${String(second)}。`);

  const concurrent = await Promise.all([
    SplashScreen.preventAutoHideAsync(),
    SplashScreen.preventAutoHideAsync(),
    SplashScreen.preventAutoHideAsync(),
  ]);
  assertCondition(
    concurrent.every(value => value === true),
    `并发调用返回值异常：${JSON.stringify(concurrent)}`
  );

  return `单次=${String(first)}，二次=${String(second)}，并发 3 次=${JSON.stringify(concurrent)}`;
}

export default function SplashPreventAutoHideCase() {
  return <SplashScreenCase spec={splashScreenCases['F-01-002']} execute={execute} />;
}
