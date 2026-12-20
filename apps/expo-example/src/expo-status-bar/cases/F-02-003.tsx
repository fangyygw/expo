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
  const logs: string[] = [];

  try {
    setStatusBarStyle(undefined as never);
    const undefinedResult = readRNBarStyle();
    assertCondition(
      undefinedResult === autoExpected,
      `setStatusBarStyle(undefined) -> "${undefinedResult}"，预期回退 auto 折算值 "${autoExpected}"。`
    );
    logs.push(`[1] setStatusBarStyle(undefined) -> "${undefinedResult}"（按 auto 回退，预期 "${autoExpected}"，通过）`);

    setStatusBarHidden(false, undefined);
    const hiddenAfterUndefined = readRNHidden();
    assertCondition(
      hiddenAfterUndefined === false,
      'setStatusBarHidden(false, undefined) 应保持 hidden=false。'
    );
    logs.push(`[2] setStatusBarHidden(false, undefined) -> hidden=${String(hiddenAfterUndefined)}（不抛错，通过）`);

    StatusBar.setStyle('bogus' as never);
    const bogusResult = readRNBarStyle();
    assertCondition(
      bogusResult === 'dark-content',
      `StatusBar.setStyle("bogus") -> "${bogusResult}"，预期静默回退 "dark-content"。`
    );
    logs.push(`[3] StatusBar.setStyle("bogus") -> "${bogusResult}"（安全静默回退，不抛错，通过）`);
  } finally {
    restoreDefaultStatusBar();
  }

  logs.push(`[4] 清理复位：barStyle=${readRNBarStyle()}，hidden=${String(readRNHidden())}`);
  logs.push('结论：缺省参数与非法样式边界校验全部通过，已恢复默认状态。');
  return logs.join('\n');
}

export default function StatusBarBoundaryCase() {
  return <StatusBarCase spec={statusBarCases['F-02-003']} execute={execute} />;
}
