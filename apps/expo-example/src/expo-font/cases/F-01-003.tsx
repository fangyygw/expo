import * as Font from 'expo-font';
import { Platform } from 'react-native';
import { FontCase } from '../FontCase';
import { fontCases } from '../config';
import { assertFontState, bundledFamily, expectFontError, fontSource } from '../fixtures';

async function execute() {
  const first = 'ExpoExampleMapFirst';
  const second = 'ExpoExampleMapSecond';
  const supportsUnload = String(Platform.OS) === 'harmony' || Platform.OS === 'web';
  try {
    await Font.loadAsync({ [first]: fontSource, [second]: { uri: fontSource } });
    assertFontState(first, true);
    assertFontState(second, true);
    if (!supportsUnload) {
      const code = await expectFontError(() => Font.unloadAsync(first), 'ERR_UNAVAILABLE');
      assertFontState(bundledFamily, true);
      return `两种资源形式均加载成功；当前平台 (${String(Platform.OS)}) 调用 unloadAsync 抛出预期 ${code}，内置字体状态正常。`;
    }
    await Font.unloadAsync(first);
    assertFontState(first, false);
    assertFontState(second, true);
    await Font.loadAsync(first, fontSource);
    assertFontState(first, true);
    await Font.unloadAsync({ [first]: {}, [second]: {} });
    assertFontState(first, false);
    assertFontState(second, false);
    assertFontState(bundledFamily, true);
    return '两种资源形式均加载成功，单独注销、同名重载和批量注销均未影响内置字体。';
  } finally {
    if (supportsUnload) {
      await Promise.all([
        Font.unloadAsync(first).catch(() => {}),
        Font.unloadAsync(second).catch(() => {}),
      ]);
    }
  }
}

export default function FontUnloadCase() {
  return <FontCase spec={fontCases['F-01-003']} execute={execute} />;
}
