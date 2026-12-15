import * as SplashScreen from 'expo-splash-screen';
import { SplashScreenCase } from '../SplashScreenCase';
import { splashScreenCases } from '../config';
import { assertCondition, getSplashNativeModule } from '../helpers';

export async function execute() {
  const nativeModule = getSplashNativeModule();
  assertCondition(nativeModule !== null, '未检测到 ExpoSplashScreen 原生模块。');

  const syncResult = SplashScreen.hide();
  assertCondition(syncResult === undefined, `hide() 预期返回 undefined，实际 ${String(syncResult)}。`);

  const asyncResult = await SplashScreen.hideAsync();
  assertCondition(asyncResult === undefined, `hideAsync() 预期返回 undefined，实际 ${String(asyncResult)}。`);

  const nativeHideAsyncResult = await nativeModule.hideAsync?.();
  assertCondition(
    nativeHideAsyncResult === undefined,
    `原生 hideAsync() 预期返回 undefined，实际 ${String(nativeHideAsyncResult)}。`
  );

  const prevented = await SplashScreen.preventAutoHideAsync();
  assertCondition(prevented === true, `交错调用 preventAutoHideAsync() 预期返回 true，实际 ${String(prevented)}。`);

  SplashScreen.hide();
  const batch = await Promise.all([
    SplashScreen.hideAsync(),
    SplashScreen.hideAsync(),
    nativeModule.internalPreventAutoHideAsync?.(),
    nativeModule.internalMaybeHideAsync?.(),
  ]);
  assertCondition(
    batch.every(value => value === undefined),
    `并发隐藏及内部方法返回值异常：${JSON.stringify(batch)}`
  );

  return '同步 hide、异步/原生 hideAsync 与 preventAutoHideAsync 交错及并发调用均幂等完成';
}

export default function SplashHideIdempotentCase() {
  return <SplashScreenCase spec={splashScreenCases['F-01-003']} execute={execute} />;
}
