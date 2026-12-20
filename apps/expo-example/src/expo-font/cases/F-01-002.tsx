import * as Font from 'expo-font';
import { Platform } from 'react-native';
import { FontCase } from '../FontCase';
import { fontCases } from '../config';
import { assertFontState, fontSource } from '../fixtures';

let attempt = 0;

export async function execute() {
  const family = `ExpoExampleConcurrent${++attempt}`;
  assertFontState(family, false);
  const first = Font.loadAsync(family, fontSource);
  const second = Font.loadAsync(family, fontSource);
  const loading = Font.isLoading(family);
  let count = 0;
  const supportsUnload = String(Platform.OS) === 'harmony' || Platform.OS === 'web';
  try {
    await Promise.all([first, second]);
    assertFontState(family, true);
    count = Font.getLoadedFonts().filter(name => name === family).length;
    if (!loading || count !== 1) throw new Error(`加载中=${loading}，系列数=${count}`);
  } finally {
    if (supportsUnload) {
      await Font.unloadAsync(family).catch(() => {});
    }
  }
  if (supportsUnload) {
    assertFontState(family, false);
    return `加载中=${loading}，完成后重复次数=${count}，清理后已注销。`;
  }
  return `加载中=${loading}，完成后重复次数=${count}（当前平台不支持 unloadAsync，已跳过注销校验）。`;
}

export default function ConcurrentFontCase() {
  return <FontCase spec={fontCases['F-01-002']} execute={execute} />;
}
