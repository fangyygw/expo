import {
  StatusBar,
  setStatusBarHidden,
  setStatusBarStyle,
  type StatusBarAnimation,
  type StatusBarStyle,
} from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Appearance, Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { statusBarSpecStyles } from '../StatusBarCase';
import { statusBarCases } from '../config';
import {
  assertCondition,
  expectedBarStyleFor,
  readRNBarStyle,
  readRNHidden,
  readRNTopStackEntry,
  restoreDefaultStatusBar,
  sleep,
} from '../helpers';

const STYLE_CHOICES: readonly StatusBarStyle[] = ['auto', 'inverted', 'light', 'dark'];
const ANIMATION_CHOICES: readonly StatusBarAnimation[] = ['none', 'fade', 'slide'];

export default function StatusBarVisualControlCase() {
  const spec = statusBarCases['F-03-002'];
  const { state, run } = useCaseResult();

  const [mode, setMode] = useState<'declarative' | 'imperative'>('declarative');
  const [barStyle, setBarStyle] = useState<StatusBarStyle>('auto');
  const [hidden, setHidden] = useState(false);
  const [animated, setAnimated] = useState(true);
  const [animation, setAnimation] = useState<StatusBarAnimation>('fade');

  useEffect(() => () => {
    restoreDefaultStatusBar();
  }, []);

  function runWithPreAssertion(task: () => Promise<string> | string) {
    void run(async () => await task());
  }

  async function verifyDeclarativeState(expectedStyle: StatusBarStyle, expectedHidden: boolean, actionDesc: string) {
    await sleep(100);
    const expectedMapped = expectedBarStyleFor(expectedStyle);
    const top = readRNTopStackEntry();
    assertCondition(
      top?.barStyle?.value === expectedMapped,
      `前置断言失败：声明式栈顶 barStyle="${String(top?.barStyle?.value)}"，预期 "${expectedMapped}"。`
    );
    assertCondition(
      top?.hidden?.value === expectedHidden,
      `前置断言失败：声明式栈顶 hidden=${String(top?.hidden?.value)}，预期 ${String(expectedHidden)}。`
    );
    return (
      `${actionDesc}\n`
      + `前置断言通过：声明式栈顶 barStyle=${String(top?.barStyle?.value)}，hidden=${String(top?.hidden?.value)}\n`
      + '请目视屏幕顶部系统状态栏文字颜色与显示状态进行人工审核。'
    );
  }

  function applyStyle(nextStyle: StatusBarStyle) {
    setBarStyle(nextStyle);
    const expectedMapped = expectedBarStyleFor(nextStyle);
    if (mode === 'imperative') {
      runWithPreAssertion(() => {
        StatusBar.setStyle(nextStyle, animated);
        const actual = readRNBarStyle();
        assertCondition(
          actual === expectedMapped,
          `前置断言失败：StatusBar.setStyle("${nextStyle}") -> "${actual}"，预期 "${expectedMapped}"。`
        );
        return (
          `[命令式] StatusBar.setStyle("${nextStyle}", ${String(animated)})\n`
          + `前置断言通过：RN barStyle=${actual}（预期 ${expectedMapped}），hidden=${String(readRNHidden())}\n`
          + '请目视屏幕顶部状态栏图标明暗变化进行人工审核。'
        );
      });
    } else {
      runWithPreAssertion(() =>
        verifyDeclarativeState(
          nextStyle,
          hidden,
          `[声明式] <StatusBar style="${nextStyle}" hidden={${String(hidden)}} animated={${String(animated)}} />`
        )
      );
    }
  }

  function applyHidden(nextHidden: boolean) {
    setHidden(nextHidden);
    if (mode === 'imperative') {
      runWithPreAssertion(() => {
        StatusBar.setHidden(nextHidden, animation);
        const actualHidden = readRNHidden();
        assertCondition(
          actualHidden === nextHidden,
          `前置断言失败：StatusBar.setHidden(${String(nextHidden)}, "${animation}") -> ${String(actualHidden)}。`
        );
        return (
          `[命令式] StatusBar.setHidden(${String(nextHidden)}, "${animation}")\n`
          + `前置断言通过：RN hidden=${String(actualHidden)}，barStyle=${readRNBarStyle()}\n`
          + '请目视屏幕顶部状态栏是否已按预期隐藏/显示。'
        );
      });
    } else {
      runWithPreAssertion(() =>
        verifyDeclarativeState(
          barStyle,
          nextHidden,
          `[声明式] <StatusBar style="${barStyle}" hidden={${String(nextHidden)}} hideTransitionAnimation="${animation}" />`
        )
      );
    }
  }

  function applyLegacyAliases() {
    setMode('imperative');
    runWithPreAssertion(() => {
      const expectedMapped = expectedBarStyleFor(barStyle);
      setStatusBarStyle(barStyle, animated);
      setStatusBarHidden(hidden, animation);
      const actualStyle = readRNBarStyle();
      const actualHidden = readRNHidden();
      assertCondition(
        actualStyle === expectedMapped,
        `前置断言失败：setStatusBarStyle("${barStyle}") -> "${actualStyle}"，预期 "${expectedMapped}"。`
      );
      assertCondition(
        actualHidden === hidden,
        `前置断言失败：setStatusBarHidden(${String(hidden)}) -> ${String(actualHidden)}。`
      );
      return (
        `[别名 API] setStatusBarStyle("${barStyle}", ${String(animated)}) & setStatusBarHidden(${String(hidden)}, "${animation}")\n`
        + `前置断言通过：barStyle=${actualStyle}，hidden=${String(actualHidden)}\n`
        + '请目视屏幕顶部状态栏状态是否一致。'
      );
    });
  }

  function resetAll() {
    setBarStyle('auto');
    setHidden(false);
    setAnimated(true);
    setAnimation('fade');
    restoreDefaultStatusBar();
    runWithPreAssertion(async () => {
      if (mode === 'declarative') {
        return verifyDeclarativeState('auto', false, '[恢复默认] 声明式已重置为 style="auto", hidden={false}');
      }
      const expectedAuto = expectedBarStyleFor('auto');
      assertCondition(readRNBarStyle() === expectedAuto, `复位后 barStyle=${readRNBarStyle()}，预期 ${expectedAuto}。`);
      assertCondition(readRNHidden() === false, `复位后 hidden=${String(readRNHidden())}，预期 false。`);
      return `[恢复默认] 命令式已复位：style=auto（${expectedAuto}），hidden=false\n前置断言通过，请确认顶部状态栏恢复可见与默认图标颜色。`;
    });
  }

  return (
    <>
      {mode === 'declarative'
        ? (
            <StatusBar
              style={barStyle}
              hidden={hidden}
              animated={animated}
              hideTransitionAnimation={animation}
            />
          )
        : null}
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
          本页面处于浅色背景（#F2F2F7），切换为 light 时浅色文字在浅底上会变淡，可直观区分 light 与 dark 效果。
          注：hideTransitionAnimation（fade / slide）为 iOS 专属过渡动画，HarmonyOS 上安全接收但不区分淡入/滑出效果；离开页面会自动复位。
        </Note>
        <ActionRow>
          <ActionButton
            label="声明式组件"
            tone={mode === 'declarative' ? 'primary' : 'secondary'}
            onPress={() => {
              setMode('declarative');
              runWithPreAssertion(() =>
                verifyDeclarativeState(
                  barStyle,
                  hidden,
                  `[切换模式] 已切换到声明式 <StatusBar>（style=${barStyle}, hidden=${String(hidden)}）`
                )
              );
            }}
          />
          <ActionButton
            label="命令式 API"
            tone={mode === 'imperative' ? 'primary' : 'secondary'}
            onPress={() => {
              setMode('imperative');
              runWithPreAssertion(() => {
                StatusBar.setStyle(barStyle, animated);
                StatusBar.setHidden(hidden, animation);
                const actualStyle = readRNBarStyle();
                const actualHidden = readRNHidden();
                assertCondition(
                  actualStyle === expectedBarStyleFor(barStyle),
                  `前置断言失败：barStyle="${actualStyle}"，预期 "${expectedBarStyleFor(barStyle)}"。`
                );
                assertCondition(actualHidden === hidden, `前置断言失败：hidden=${String(actualHidden)}。`);
                return (
                  `[切换模式] 已切换到命令式 API 并同步应用（style=${barStyle}, hidden=${String(hidden)}）\n`
                  + `前置断言通过：barStyle=${actualStyle}，hidden=${String(actualHidden)}`
                );
              });
            }}
          />
        </ActionRow>
        <ActionRow>
          {STYLE_CHOICES.map(choice => (
            <ActionButton
              key={choice}
              label={`style: ${choice}`}
              tone={barStyle === choice ? 'primary' : 'secondary'}
              onPress={() => applyStyle(choice)}
            />
          ))}
        </ActionRow>
        <ActionRow>
          <ActionButton
            label={hidden ? '显示状态栏' : '隐藏状态栏'}
            tone={hidden ? 'danger' : 'primary'}
            onPress={() => applyHidden(!hidden)}
          />
          <ActionButton
            label={`animated: ${String(animated)}`}
            tone="secondary"
            onPress={() => setAnimated(prev => !prev)}
          />
          <ActionButton
            label={`动画: ${animation}`}
            tone="secondary"
            onPress={() => {
              const next = ANIMATION_CHOICES[(ANIMATION_CHOICES.indexOf(animation) + 1) % ANIMATION_CHOICES.length] ?? 'fade';
              setAnimation(next);
            }}
          />
        </ActionRow>
        <ActionRow>
          <ActionButton label="使用别名 API 应用" tone="secondary" onPress={applyLegacyAliases} />
          <ActionButton label="恢复默认" tone="secondary" onPress={resetAll} />
        </ActionRow>
        <DataRow label="控制模式" value={mode === 'declarative' ? '声明式 <StatusBar>' : '命令式 StatusBar.set*'} />
        <DataRow label="当前系统色系" value={Appearance.getColorScheme() ?? 'light'} />
        <DataRow label="目标样式 / 折算" value={`${barStyle} -> ${expectedBarStyleFor(barStyle)}`} />
        <DataRow label="目标隐藏状态" value={hidden ? 'hidden=true' : 'hidden=false'} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          state={state}
          expected={spec.expected}
          manual
          ready={state.phase === 'success'}
        />
      </Panel>
    </>
  );
}
