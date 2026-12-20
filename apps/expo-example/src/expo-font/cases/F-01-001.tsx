import * as Font from 'expo-font';
import { FontCase } from '../FontCase';
import { fontCases } from '../config';
import { assertFontState, bundledFamily } from '../fixtures';

export function execute() {
  assertFontState(bundledFamily, true);
  const loadedCount = Font.getLoadedFonts().length;
  return `${bundledFamily} 已自动注册（isLoaded=true，isLoading=false，已注册字体总数=${loadedCount}）。`;
}

export default function BundledFontCase() {
  return <FontCase spec={fontCases['F-01-001']} execute={execute} />;
}
