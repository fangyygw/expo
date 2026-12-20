import * as SplashScreen from 'expo-splash-screen';
import { SplashScreenCase } from '../SplashScreenCase';
import { splashScreenCases } from '../config';
import { assertCondition, getSplashNativeModule } from '../helpers';

export async function execute() {
  const logs: string[] = [];
  assertCondition(getSplashNativeModule() !== null, '未检测到 ExpoSplashScreen 原生模块。');

  const first = await SplashScreen.preventAutoHideAsync();
  assertCondition(first === true, `首次调用预期返回 true，实际 ${String(first)}。`);
  logs.push(`[1/3] preventAutoHideAsync() 首次调用 -> ${String(first)} (PASS)`);

  const second = await SplashScreen.preventAutoHideAsync();
  assertCondition(second === true, `二次调用预期返回 true，实际 ${String(second)}。`);
  logs.push(`[2/3] preventAutoHideAsync() 二次调用 -> ${String(second)} (PASS)`);

  const concurrent = await Promise.all([
    SplashScreen.preventAutoHideAsync(),
    SplashScreen.preventAutoHideAsync(),
    SplashScreen.preventAutoHideAsync(),
  ]);
  assertCondition(
    concurrent.every(value => value === true),
    `并发调用返回值异常：${JSON.stringify(concurrent)}`
  );
  logs.push(`[3/3] preventAutoHideAsync() 并发 3 次 -> ${JSON.stringify(concurrent)} (PASS)`);

  return logs.join('\n');
}

export default function SplashPreventAutoHideCase() {
  return <SplashScreenCase spec={splashScreenCases['F-01-002']} execute={execute} />;
}
