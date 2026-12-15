import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { DataRow } from '../../ui';
import { StatusBarCase } from '../StatusBarCase';
import { statusBarCases } from '../config';
import {
  assertCondition,
  expectedBarStyleFor,
  getRNStatusBarInternal,
  readRNStackLength,
  restoreDefaultStatusBar,
  sleep,
} from '../helpers';

export default function StatusBarDeclarativeStackCase() {
  const [mounted, setMounted] = useState(false);
  const [stackInfo, setStackInfo] = useState<string>('待执行');

  useEffect(() => () => {
    restoreDefaultStatusBar();
  }, []);

  async function execute(): Promise<string> {
    const stackBefore = readRNStackLength();
    const expectedInverted = expectedBarStyleFor('inverted');

    try {
      setMounted(true);
      await sleep(300);

      const stackDuring = getRNStatusBarInternal()._propsStack;
      assertCondition(
        stackDuring.length === stackBefore + 1,
        `挂载后 _propsStack 长度为 ${String(stackDuring.length)}，预期 ${String(stackBefore + 1)}。`
      );
      const topEntry = stackDuring[stackDuring.length - 1];
      assertCondition(
        topEntry?.barStyle?.value === expectedInverted,
        `栈顶 barStyle=${String(topEntry?.barStyle?.value)}，预期 inverted 折算值 ${expectedInverted}。`
      );

      setMounted(false);
      await sleep(300);

      const stackAfter = readRNStackLength();
      assertCondition(
        stackAfter === stackBefore,
        `卸载后 _propsStack 长度为 ${String(stackAfter)}，预期还原为 ${String(stackBefore)}。`
      );

      const summary = `栈深度 ${String(stackBefore)} -> ${String(stackBefore + 1)}（top=${expectedInverted}）-> ${String(stackAfter)}`;
      setStackInfo(summary);
      return `声明式组件挂载压栈与卸载出栈全部通过：${summary}`;
    } finally {
      setMounted(false);
      restoreDefaultStatusBar();
    }
  }

  return (
    <>
      {mounted ? <StatusBar style="inverted" hidden={false} hideTransitionAnimation="fade" /> : null}
      <StatusBarCase
        spec={statusBarCases['F-03-001']}
        execute={execute}
        extraContent={<DataRow label="最近一次栈变化" value={stackInfo} />}
      />
    </>
  );
}
