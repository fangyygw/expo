import { StatusBar, setStatusBarHidden, setStatusBarStyle } from 'expo-status-bar';
import { StatusBarCase } from '../StatusBarCase';
import { statusBarCases } from '../config';
import {
  assertCondition,
  expectedBarStyleFor,
  readRNBarStyle,
  readRNHidden,
  restoreDefaultStatusBar,
} from '../helpers';

export function execute(): string {
  const autoExpected = expectedBarStyleFor('auto');

  try {
    setStatusBarStyle(undefined as never);
    const undefinedResult = readRNBarStyle();
    assertCondition(
      undefinedResult === autoExpected,
      `setStatusBarStyle(undefined) -> "${undefinedResult}"，预期回退 auto 折算值 "${autoExpected}"。`
    );

    setStatusBarHidden(false, undefined);
    assertCondition(readRNHidden() === false, 'setStatusBarHidden(false, undefined) 应保持 hidden=false。');

    StatusBar.setStyle('bogus' as never);
    const bogusResult = readRNBarStyle();
    assertCondition(
      bogusResult === 'dark-content',
      `StatusBar.setStyle("bogus") -> "${bogusResult}"，预期静默回退 "dark-content"。`
    );

    return `undefined style -> ${undefinedResult}（auto），undefined animation 正常，"bogus" 不抛错并回退 ${bogusResult}，已复位`;
  } finally {
    restoreDefaultStatusBar();
  }
}

export default function StatusBarBoundaryCase() {
  return <StatusBarCase spec={statusBarCases['F-02-003']} execute={execute} />;
}
