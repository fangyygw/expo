import { hideAsync } from 'expo-splash-screen';
import { SplashScreenCase } from '../SplashScreenCase';
import { splashScreenCases } from '../config';
import { assertCondition, getSplashNativeModule } from '../helpers';

export async function execute() {
  const logs: string[] = [];
  assertCondition(getSplashNativeModule() !== null, '未检测到 ExpoSplashScreen 原生模块。');
  logs.push('[1/3] 原生模块检查：ExpoSplashScreen 已注册');

  const first = await hideAsync();
  assertCondition(first === undefined, `首次 hideAsync() 预期返回 undefined，实际 ${String(first)}。`);
  logs.push(`[2/3] 首次调用 await hideAsync() -> ${String(first)} (PASS)`);

  const second = await hideAsync();
  assertCondition(second === undefined, `二次 hideAsync() 预期返回 undefined，实际 ${String(second)}。`);
  logs.push(`[3/3] 二次调用 await hideAsync() -> ${String(second)} (PASS)`);

  return logs.join('\n');
}

export default function TestCase() {
  return <SplashScreenCase spec={splashScreenCases['F-04-002']} execute={execute} />;
}
