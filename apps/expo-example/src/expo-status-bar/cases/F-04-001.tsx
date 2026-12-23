import { StatusBar, type StatusBarAnimation } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Note, Panel } from '../../ui';
import { statusBarSpecStyles } from '../StatusBarCase';
import { statusBarCases } from '../config';
import {
  assertCondition,
  readRNHidden,
  readRNTopStackEntry,
  restoreDefaultStatusBar,
  sleep,
} from '../helpers';

const TRANSITIONS: readonly StatusBarAnimation[] = ['slide', 'fade', 'none'];

export default function StatusBarPlatformBoundaryCase() {
  const spec = statusBarCases['F-04-001'];
  const { state, run } = useCaseResult();
  const [activeTransition, setActiveTransition] = useState<StatusBarAnimation | null>(null);
  const [stepLogs, setStepLogs] = useState<string[]>([]);

  useEffect(() => () => {
    restoreDefaultStatusBar();
  }, []);

  async function verifyPlatformBoundary(): Promise<string> {
    const logs: string[] = [];
    try {
      for (const [i, transition] of TRANSITIONS.entries()) {
        setActiveTransition(transition);
        await sleep(120);

        const top = readRNTopStackEntry();
        const expectedStackTransition = transition === 'none' ? 'fade' : transition;
        assertCondition(
          top?.hidden?.value === true,
          `hideTransitionAnimation="${transition}" 挂载后栈顶 hidden=${String(top?.hidden?.value)}，预期 true。`
        );
        assertCondition(
          top?.hidden?.transition === expectedStackTransition,
          `hideTransitionAnimation="${transition}" 栈顶 transition=${String(top?.hidden?.transition)}，预期 "${expectedStackTransition}"。`
        );
        logs.push(
          `[${String(i + 1)}] 声明式 <StatusBar hidden={true} hideTransitionAnimation="${transition}" />：不崩溃，栈顶 hidden=true, transition=${String(top?.hidden?.transition)}`
        );
      }

      setActiveTransition(null);
      await sleep(120);

      StatusBar.setHidden(true, 'slide');
      assertCondition(readRNHidden() === true, 'StatusBar.setHidden(true, "slide") 后 hidden 应为 true。');
      StatusBar.setHidden(false, 'fade');
      assertCondition(readRNHidden() === false, 'StatusBar.setHidden(false, "fade") 后 hidden 应为 false。');
      logs.push('[4] 命令式 StatusBar.setHidden(true, "slide") -> StatusBar.setHidden(false, "fade")：均不崩溃且显隐正常复位');
    } finally {
      setActiveTransition(null);
      restoreDefaultStatusBar();
      setStepLogs([...logs]);
    }

    assertCondition(readRNHidden() === false, '清理后 hidden 应恢复为 false。');
    logs.push('[5] 清理复位：hidden=false（已恢复默认可见状态）');
    setStepLogs([...logs]);

    if (Platform.OS === 'ios') {
      const iosMajor = Number.parseInt(String(Platform.Version), 10);
      if (Number.isFinite(iosMajor) && iosMajor >= 27) {
        throw new CaseConditionError(
          `不可跨 SDK 原因：虽然 hideTransitionAnimation 在 Expo SDK 57 中标注为 @platform ios，但 Apple 在 iOS 27+ SDK（UIApplication.h）中已停用 React Native 0.86 RCTStatusBarManager 依赖的 UIApplication.setStatusBarHidden:withAnimation:（当前运行 iOS ${String(Platform.Version)}），系统底层将其视为空操作。\n`
          + '已验证的安全降级行为：none / fade / slide 参数在声明式组件与命令式 setHidden 中均安全接收、不崩溃，栈顶状态正常并已复位。'
        );
      }
      return logs.join('\n');
    }

    throw new CaseConditionError(
      '不可跨平台原因：hideTransitionAnimation（fade / slide 过渡动画样式）在 Expo SDK 57 中标注为 @platform ios，'
      + `${Platform.OS} 平台不区分 fade 与 slide 隐藏动画。\n`
      + '已验证的安全降级行为：none / fade / slide 参数在声明式组件与命令式 setHidden 中均安全接收、不崩溃，状态栏显隐正常切换并已复位。'
    );
  }

  return (
    <>
      {activeTransition ? (
        <StatusBar hidden animated hideTransitionAnimation={activeTransition} />
      ) : null}
      <Panel eyebrow="用例说明">
        <View style={statusBarSpecStyles.specBlock}>
          <Text style={statusBarSpecStyles.specHeading}>前置条件</Text>
          <Text style={statusBarSpecStyles.specText}>{spec.precondition}</Text>
        </View>
        <View style={statusBarSpecStyles.specBlock}>
          <Text style={statusBarSpecStyles.specHeading}>测试步骤</Text>
          <Text style={statusBarSpecStyles.specText}>{spec.steps}</Text>
        </View>
        <View style={statusBarSpecStyles.specBlock}>
          <Text style={statusBarSpecStyles.specHeading}>预期结果</Text>
          <Text style={statusBarSpecStyles.specText}>{spec.expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={spec.title}>
        <Note>
          SDK 57 中 hideTransitionAnimation 属于 iOS 专属过渡动画选项（iOS 26 及以下 SDK 判 PASS）。Android / HarmonyOS 本身不区分淡入/滑出隐藏动画，且 Apple 在 iOS 27+ SDK（UIApplication.h）中停用了 RN 0.86 RCTStatusBarManager 依赖的旧接口；上述环境均先校验不崩溃，再于 Result 中标注「条件不满足」及原因。
        </Note>
        <ActionButton
          label={spec.action}
          disabled={state.phase === 'running'}
          onPress={() => void run(verifyPlatformBoundary)}
        />
        <View style={statusBarSpecStyles.logBox}>
          <Text style={statusBarSpecStyles.logTitle}>安全降级校验日志</Text>
          <Text selectable style={statusBarSpecStyles.logText}>
            {stepLogs.length > 0
              ? stepLogs.join('\n')
              : `点击「${spec.action}」后，此处将展示 none / fade / slide 的安全降级校验明细。`}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={spec.expected} />
      </Panel>
    </>
  );
}
