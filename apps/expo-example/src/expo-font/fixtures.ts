import AntDesign from '@expo/vector-icons/AntDesign';
import * as Font from 'expo-font';
import { Platform } from 'react-native';

export const bundledFamily = Platform.OS === 'ios' ? 'anticon' : 'AntDesign';
export const fontSource = AntDesign.font.anticon;

export function assertFontState(family: string, loaded: boolean) {
  const actualLoaded = Font.isLoaded(family);
  const listed = Font.getLoadedFonts().includes(family);
  const loading = Font.isLoading(family);
  if (actualLoaded !== loaded || listed !== loaded || loading) {
    throw new Error(`${family || '(空系列名)'}: isLoaded=${actualLoaded}, 已列出=${listed}, isLoading=${loading}`);
  }
}

export async function expectFontError(run: () => Promise<unknown>, expected: string) {
  try {
    await run();
  } catch (error) {
    const actual = (error as { code?: string } | null)?.code;
    if (actual === expected) return actual;
    throw new Error(`预期 ${expected}，实际 ${actual ?? String(error)}`);
  }
  throw new Error(`预期 ${expected}，调用却成功。`);
}
