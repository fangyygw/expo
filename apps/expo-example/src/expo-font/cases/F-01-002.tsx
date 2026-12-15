import * as Font from 'expo-font';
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
  try {
    await Promise.all([first, second]);
    assertFontState(family, true);
    const count = Font.getLoadedFonts().filter(name => name === family).length;
    if (!loading || count !== 1) throw new Error(`加载中=${loading}，系列数=${count}`);
    return `加载中=${loading}，完成后重复次数=${count}，已清理临时系列。`;
  } finally {
    await Font.unloadAsync(family).catch(() => {});
  }
}

export default function ConcurrentFontCase() {
  return <FontCase spec={fontCases['F-01-002']} execute={execute} />;
}
