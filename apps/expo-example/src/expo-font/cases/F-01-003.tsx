import * as Font from 'expo-font';
import { FontCase } from '../FontCase';
import { fontCases } from '../config';
import { assertFontState, bundledFamily, fontSource } from '../fixtures';

async function execute() {
  const first = 'ExpoExampleMapFirst';
  const second = 'ExpoExampleMapSecond';
  try {
    await Font.loadAsync({ [first]: fontSource, [second]: { uri: fontSource } });
    assertFontState(first, true);
    assertFontState(second, true);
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
    await Promise.all([Font.unloadAsync(first), Font.unloadAsync(second)]);
  }
}

export default function FontUnloadCase() {
  return <FontCase spec={fontCases['F-01-003']} execute={execute} />;
}
