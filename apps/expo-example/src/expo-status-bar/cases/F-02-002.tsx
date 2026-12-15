import { StatusBar, setStatusBarHidden, type StatusBarAnimation } from 'expo-status-bar';
import { StatusBarCase } from '../StatusBarCase';
import { statusBarCases } from '../config';
import { assertCondition, readRNHidden, restoreDefaultStatusBar } from '../helpers';

const ANIMATIONS: readonly StatusBarAnimation[] = ['none', 'fade', 'slide'];

export function execute(): string {
  try {
    StatusBar.setHidden(true);
    assertCondition(readRNHidden() === true, `StatusBar.setHidden(true) 后 hidden=${String(readRNHidden())}，预期 true。`);

    for (const animation of ANIMATIONS) {
      StatusBar.setHidden(true, animation);
      assertCondition(
        readRNHidden() === true,
        `StatusBar.setHidden(true, "${animation}") 后 hidden=${String(readRNHidden())}，预期 true。`
      );
      setStatusBarHidden(false, animation);
      assertCondition(
        readRNHidden() === false,
        `setStatusBarHidden(false, "${animation}") 后 hidden=${String(readRNHidden())}，预期 false。`
      );
    }
  } finally {
    restoreDefaultStatusBar();
  }

  assertCondition(readRNHidden() === false, `复位后 hidden=${String(readRNHidden())}，预期 false。`);
  return `setHidden / setStatusBarHidden 在 ${ANIMATIONS.join(' / ')} 动画参数下往返翻转正常，终态 hidden=false`;
}

export default function StatusBarHiddenImperativeCase() {
  return <StatusBarCase spec={statusBarCases['F-02-002']} execute={execute} />;
}
