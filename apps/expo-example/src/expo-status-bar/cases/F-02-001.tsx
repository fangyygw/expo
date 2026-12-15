import { StatusBar, setStatusBarStyle, type StatusBarStyle } from 'expo-status-bar';
import { Appearance } from 'react-native';
import { StatusBarCase } from '../StatusBarCase';
import { statusBarCases } from '../config';
import {
  assertCondition,
  expectedBarStyleFor,
  readRNBarStyle,
  restoreDefaultStatusBar,
} from '../helpers';

const STYLES: readonly StatusBarStyle[] = ['light', 'dark', 'auto', 'inverted'];

export function execute(): string {
  const scheme = Appearance.getColorScheme() ?? 'light';
  const mappings: string[] = [];

  try {
    for (const style of STYLES) {
      const expected = expectedBarStyleFor(style);

      StatusBar.setStyle(style);
      const viaStatic = readRNBarStyle();
      assertCondition(
        viaStatic === expected,
        `StatusBar.setStyle("${style}") -> "${viaStatic}"，预期 "${expected}"（scheme=${scheme}）。`
      );

      setStatusBarStyle(style, true);
      const viaAlias = readRNBarStyle();
      assertCondition(
        viaAlias === expected,
        `setStatusBarStyle("${style}", true) -> "${viaAlias}"，预期 "${expected}"（scheme=${scheme}）。`
      );

      mappings.push(`${style}->${viaAlias}`);
    }
  } finally {
    restoreDefaultStatusBar();
  }

  return `scheme=${scheme}，四值折算全部通过（${mappings.join(', ')}），已恢复默认 auto`;
}

export default function StatusBarStyleMappingCase() {
  return <StatusBarCase spec={statusBarCases['F-02-001']} execute={execute} />;
}
