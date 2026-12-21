import * as SplashScreen from 'expo-splash-screen';
import { Platform } from 'react-native';
import { SplashScreenCase } from '../SplashScreenCase';
import { splashScreenCases } from '../config';
import { assertCondition, getSplashNativeModule } from '../helpers';

export async function execute() {
  const logs: string[] = [];
  const nativeModule = getSplashNativeModule();
  assertCondition(nativeModule !== null, '未检测到 ExpoSplashScreen 原生模块。');

  const syncResult = SplashScreen.hide();
  assertCondition(syncResult === undefined, `hide() 预期返回 undefined，实际 ${String(syncResult)}。`);
  logs.push(`[1/5] SplashScreen.hide() -> ${String(syncResult)} (PASS)`);

  const asyncResult = await SplashScreen.hideAsync();
  assertCondition(asyncResult === undefined, `hideAsync() 预期返回 undefined，实际 ${String(asyncResult)}。`);
  logs.push(`[2/5] await SplashScreen.hideAsync() -> ${String(asyncResult)} (PASS)`);

  const nativeHideAsyncResult = await nativeModule.hideAsync?.();
  assertCondition(
    nativeHideAsyncResult === undefined
      || (Platform.OS === 'android' && nativeHideAsyncResult === null),
    `原生 hideAsync() 预期返回 undefined（Android 为 null），实际 ${String(nativeHideAsyncResult)}。`
  );
  logs.push(`[3/5] await nativeModule.hideAsync() -> ${String(nativeHideAsyncResult)} (PASS)`);

  const prevented = await SplashScreen.preventAutoHideAsync();
  assertCondition(prevented === true, `交错调用 preventAutoHideAsync() 预期返回 true，实际 ${String(prevented)}。`);
  logs.push(`[4/5] 交错 preventAutoHideAsync() -> ${String(prevented)} (PASS)`);

  SplashScreen.hide();
  const batch = await Promise.all([
    SplashScreen.hideAsync(),
    SplashScreen.hideAsync(),
  ]);
  assertCondition(
    batch.every(value => value === undefined),
    `并发 hideAsync() 返回值异常：${JSON.stringify(batch)}`
  );
  logs.push(`[5/5] 交错 hide() + 并发 2 次 hideAsync() -> [${batch.map(String).join(', ')}] (PASS)`);

  return logs.join('\n');
}

export default function SplashHideIdempotentCase() {
  return <SplashScreenCase spec={splashScreenCases['F-01-003']} execute={execute} />;
}
