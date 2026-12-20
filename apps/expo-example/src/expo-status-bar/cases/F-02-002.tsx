import { StatusBar, setStatusBarHidden, type StatusBarAnimation } from 'expo-status-bar';
import { StatusBarCase } from '../StatusBarCase';
import { statusBarCases } from '../config';
import { assertCondition, readRNHidden, restoreDefaultStatusBar } from '../helpers';

const ANIMATIONS: readonly StatusBarAnimation[] = ['none', 'fade', 'slide'];

export function execute(): string {
  const logs: string[] = [];

  try {
    StatusBar.setHidden(true);
    const hiddenNoAnim = readRNHidden();
    assertCondition(
      hiddenNoAnim === true,
      `StatusBar.setHidden(true) 后 hidden=${String(hiddenNoAnim)}，预期 true。`
    );
    logs.push('[1] StatusBar.setHidden(true) -> hidden=true（通过）');

    for (const [i, animation] of ANIMATIONS.entries()) {
      StatusBar.setHidden(true, animation);
      const hiddenOn = readRNHidden();
      assertCondition(
        hiddenOn === true,
        `StatusBar.setHidden(true, "${animation}") 后 hidden=${String(hiddenOn)}，预期 true。`
      );
      setStatusBarHidden(false, animation);
      const hiddenOff = readRNHidden();
      assertCondition(
        hiddenOff === false,
        `setStatusBarHidden(false, "${animation}") 后 hidden=${String(hiddenOff)}，预期 false。`
      );
      logs.push(
        `[${String(i + 2)}] animation="${animation}"：setHidden(true) -> ${String(hiddenOn)}，setStatusBarHidden(false) -> ${String(hiddenOff)}（通过）`
      );
    }
  } finally {
    restoreDefaultStatusBar();
  }

  const finalHidden = readRNHidden();
  assertCondition(finalHidden === false, `复位后 hidden=${String(finalHidden)}，预期 false。`);
  logs.push(`[5] 清理复位：restoreDefaultStatusBar() -> hidden=${String(finalHidden)}`);
  logs.push(`结论：setHidden / setStatusBarHidden 在 ${ANIMATIONS.join(' / ')} 动画参数下往返翻转正常。`);

  return logs.join('\n');
}

export default function StatusBarHiddenImperativeCase() {
  return <StatusBarCase spec={statusBarCases['F-02-002']} execute={execute} />;
}
