import { StatusBar, type StatusBarAnimation, type StatusBarStyle } from 'expo-status-bar';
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

type MountConfig = {
  style: StatusBarStyle;
  hidden: boolean;
  animated: boolean;
  hideTransitionAnimation: StatusBarAnimation;
};

export default function StatusBarDeclarativeStackCase() {
  const [mountConfig, setMountConfig] = useState<MountConfig | null>(null);
  const [stackInfo, setStackInfo] = useState<string>('待执行');

  useEffect(() => () => {
    restoreDefaultStatusBar();
  }, []);

  async function execute(): Promise<string> {
    const stackBefore = readRNStackLength();
    const expectedInverted = expectedBarStyleFor('inverted');
    const logs: string[] = [`[0] 挂载前基线：_propsStack 深度 = ${String(stackBefore)}`];

    try {
      setMountConfig({
        style: 'inverted',
        hidden: true,
        animated: true,
        hideTransitionAnimation: 'slide',
      });
      await sleep(200);

      const stackMounted = getRNStatusBarInternal()._propsStack;
      assertCondition(
        stackMounted.length === stackBefore + 1,
        `挂载后 _propsStack 长度为 ${String(stackMounted.length)}，预期 ${String(stackBefore + 1)}。`
      );
      const mountedTop = stackMounted[stackMounted.length - 1];
      assertCondition(
        mountedTop?.barStyle?.value === expectedInverted,
        `挂载后栈顶 barStyle=${String(mountedTop?.barStyle?.value)}，预期 inverted 折算值 ${expectedInverted}。`
      );
      assertCondition(
        mountedTop?.barStyle?.animated === true,
        `挂载后栈顶 barStyle.animated=${String(mountedTop?.barStyle?.animated)}，预期 true。`
      );
      assertCondition(
        mountedTop?.hidden?.value === true,
        `挂载后栈顶 hidden.value=${String(mountedTop?.hidden?.value)}，预期 true。`
      );
      assertCondition(
        mountedTop?.hidden?.animated === true,
        `挂载后栈顶 hidden.animated=${String(mountedTop?.hidden?.animated)}，预期 true。`
      );
      assertCondition(
        mountedTop?.hidden?.transition === 'slide',
        `挂载后栈顶 hidden.transition=${String(mountedTop?.hidden?.transition)}，预期 "slide"。`
      );
      logs.push(
        `[1] 挂载 <StatusBar style="inverted" hidden={true} animated={true} hideTransitionAnimation="slide" />：`
        + `深度=${String(stackMounted.length)}，barStyle=${String(mountedTop?.barStyle?.value)}(animated=true)，`
        + `hidden=true(animated=true, transition=slide)（通过）`
      );

      setMountConfig({
        style: 'dark',
        hidden: false,
        animated: false,
        hideTransitionAnimation: 'none',
      });
      await sleep(200);

      const stackUpdated = getRNStatusBarInternal()._propsStack;
      assertCondition(
        stackUpdated.length === stackBefore + 1,
        `更新属性后 _propsStack 长度为 ${String(stackUpdated.length)}，预期保持 ${String(stackBefore + 1)}。`
      );
      const updatedTop = stackUpdated[stackUpdated.length - 1];
      assertCondition(
        updatedTop?.barStyle?.value === 'dark-content',
        `更新后栈顶 barStyle=${String(updatedTop?.barStyle?.value)}，预期 "dark-content"。`
      );
      assertCondition(
        updatedTop?.barStyle?.animated === false,
        `更新后栈顶 barStyle.animated=${String(updatedTop?.barStyle?.animated)}，预期 false。`
      );
      assertCondition(
        updatedTop?.hidden?.value === false,
        `更新后栈顶 hidden.value=${String(updatedTop?.hidden?.value)}，预期 false。`
      );
      assertCondition(
        updatedTop?.hidden?.animated === false,
        `更新后栈顶 hidden.animated=${String(updatedTop?.hidden?.animated)}，预期 false。`
      );
      assertCondition(
        updatedTop?.hidden?.transition === 'fade',
        `hideTransitionAnimation="none" 经封装转 undefined 后 RN 默认应为 "fade"，实际=${String(updatedTop?.hidden?.transition)}。`
      );
      logs.push(
        `[2] 更新 <StatusBar style="dark" hidden={false} animated={false} hideTransitionAnimation="none" />：`
        + `深度=${String(stackUpdated.length)}，barStyle=dark-content(animated=false)，`
        + `hidden=false(animated=false, transition=fade)（通过）`
      );

      setMountConfig(null);
      await sleep(200);

      const stackAfter = readRNStackLength();
      assertCondition(
        stackAfter === stackBefore,
        `卸载后 _propsStack 长度为 ${String(stackAfter)}，预期还原为 ${String(stackBefore)}。`
      );
      logs.push(`[3] 卸载组件：_propsStack 深度还原为 ${String(stackAfter)}（通过）`);

      const summary = `栈深度 ${String(stackBefore)} -> ${String(stackBefore + 1)} -> ${String(stackAfter)}`;
      setStackInfo(summary);
      logs.push(`结论：声明式 <StatusBar> 4 项公开属性压栈、更新与卸载出栈全部通过（${summary}）。`);
      return logs.join('\n');
    } finally {
      setMountConfig(null);
      restoreDefaultStatusBar();
    }
  }

  return (
    <>
      {mountConfig ? (
        <StatusBar
          style={mountConfig.style}
          hidden={mountConfig.hidden}
          animated={mountConfig.animated}
          hideTransitionAnimation={mountConfig.hideTransitionAnimation}
        />
      ) : null}
      <StatusBarCase
        spec={statusBarCases['F-03-001']}
        execute={execute}
        extraContent={<DataRow label="最近一次栈变化" value={stackInfo} />}
      />
    </>
  );
}
