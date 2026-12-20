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
  const logs: string[] = [`[0] 当前系统色系 Appearance.getColorScheme() = ${scheme}`];
  const mappings: string[] = [];

  try {
    for (const [i, style] of STYLES.entries()) {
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
      logs.push(
        `[${String(i + 1)}] style="${style}"：setStyle -> ${viaStatic}，setStatusBarStyle(animated=true) -> ${viaAlias}（预期 ${expected}，通过）`
      );
    }
  } finally {
    restoreDefaultStatusBar();
  }

  const afterReset = readRNBarStyle();
  const expectedAuto = expectedBarStyleFor('auto');
  assertCondition(
    afterReset === expectedAuto,
    `复位后 barStyle="${afterReset}"，预期 "${expectedAuto}"。`
  );
  logs.push(`[5] 清理复位：restoreDefaultStatusBar() -> barStyle=${afterReset}`);
  logs.push(`结论：scheme=${scheme}，四值折算全部通过（${mappings.join(', ')}）。`);

  return logs.join('\n');
}

export default function StatusBarStyleMappingCase() {
  return <StatusBarCase spec={statusBarCases['F-02-001']} execute={execute} />;
}
