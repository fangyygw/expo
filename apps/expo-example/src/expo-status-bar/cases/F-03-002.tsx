import {
  StatusBar,
  setStatusBarHidden,
  setStatusBarStyle,
  type StatusBarStyle,
} from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Appearance, Platform, Text, View } from 'react-native';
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

function isIos27OrNewer(): boolean {
  const major = Number.parseInt(String(Platform.Version), 10);
  return Platform.OS === 'ios' && Number.isFinite(major) && major >= 27;
}

function ios27Note(): string {
  return isIos27OrNewer()
    ? `\n（注：当前为 iOS ${String(Platform.Version)} / iOS 27+ SDK，系统已停用 RN 0.86 RCTStatusBarManager 依赖的 UIApplication 旧接口，状态栏视觉不发生变化属系统预期）`
    : '';
}

export default function StatusBarVisualControlCase() {
  const spec = statusBarCases['F-03-002'];
  const { state, run } = useCaseResult();

  const [mode, setMode] = useState<'declarative' | 'imperative'>('declarative');
  const [barStyle, setBarStyle] = useState<StatusBarStyle>('auto');
  const [hidden, setHidden] = useState(false);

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
      + ios27Note()
    );
  }

  function applyStyle(nextStyle: StatusBarStyle) {
    setBarStyle(nextStyle);
    const expectedMapped = expectedBarStyleFor(nextStyle);
    if (mode === 'imperative') {
      runWithPreAssertion(() => {
        StatusBar.setStyle(nextStyle);
        const actual = readRNBarStyle();
        assertCondition(
          actual === expectedMapped,
          `前置断言失败：StatusBar.setStyle("${nextStyle}") -> "${actual}"，预期 "${expectedMapped}"。`
        );
        return (
          `[命令式] StatusBar.setStyle("${nextStyle}")\n`
          + `前置断言通过：RN barStyle=${actual}（预期 ${expectedMapped}），hidden=${String(readRNHidden())}\n`
          + '请目视屏幕顶部状态栏图标明暗变化进行人工审核。'
          + ios27Note()
        );
      });
    } else {
      runWithPreAssertion(() =>
        verifyDeclarativeState(
          nextStyle,
          hidden,
          `[声明式] <StatusBar style="${nextStyle}" hidden={${String(hidden)}} />`
        )
      );
    }
  }

  function applyHidden(nextHidden: boolean) {
    setHidden(nextHidden);
    if (mode === 'imperative') {
      runWithPreAssertion(() => {
        StatusBar.setHidden(nextHidden);
        const actualHidden = readRNHidden();
        assertCondition(
          actualHidden === nextHidden,
          `前置断言失败：StatusBar.setHidden(${String(nextHidden)}) -> ${String(actualHidden)}。`
        );
        return (
          `[命令式] StatusBar.setHidden(${String(nextHidden)})\n`
          + `前置断言通过：RN hidden=${String(actualHidden)}，barStyle=${readRNBarStyle()}\n`
          + '请目视屏幕顶部状态栏是否已按预期隐藏/显示。'
          + ios27Note()
        );
      });
    } else {
      runWithPreAssertion(() =>
        verifyDeclarativeState(
          barStyle,
          nextHidden,
          `[声明式] <StatusBar style="${barStyle}" hidden={${String(nextHidden)}} />`
        )
      );
    }
  }

  function applyLegacyAliases() {
    const shouldWaitForUnmount = mode === 'declarative';
    setMode('imperative');
    runWithPreAssertion(async () => {
      if (shouldWaitForUnmount) {
        await sleep(80);
      }
      const expectedMapped = expectedBarStyleFor(barStyle);
      setStatusBarStyle(barStyle);
      setStatusBarHidden(hidden);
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
        `[别名 API] setStatusBarStyle("${barStyle}") & setStatusBarHidden(${String(hidden)})\n`
        + `前置断言通过：barStyle=${actualStyle}，hidden=${String(actualHidden)}\n`
        + '请目视屏幕顶部状态栏状态是否一致。'
        + ios27Note()
      );
    });
  }

  function resetAll() {
    setBarStyle('auto');
    setHidden(false);
    restoreDefaultStatusBar();
    runWithPreAssertion(async () => {
      if (mode === 'declarative') {
        return verifyDeclarativeState('auto', false, '[恢复默认] 声明式已重置为 style="auto", hidden={false}');
      }
      const expectedAuto = expectedBarStyleFor('auto');
      assertCondition(readRNBarStyle() === expectedAuto, `复位后 barStyle=${readRNBarStyle()}，预期 ${expectedAuto}。`);
      assertCondition(readRNHidden() === false, `复位后 hidden=${String(readRNHidden())}，预期 false。`);
      return `[恢复默认] 命令式已复位：style=auto（${expectedAuto}），hidden=false\n前置断言通过，请确认顶部状态栏恢复可见与默认图标颜色。${ios27Note()}`;
    });
  }

  return (
    <>
      {mode === 'declarative'
        ? (
            <StatusBar
              style={barStyle}
              hidden={hidden}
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
          本页面处于浅色背景（#F2F2F7），切换为 light 时状态栏图标变浅、dark 时变深；离开页面自动复位。
          注：Apple 在 iOS 27+ SDK（UIApplication.h）中已停用 React Native 0.86 RCTStatusBarManager 依赖的 UIApplication 旧状态栏接口（调用为空操作），因此在 iOS 27+ 上仅校验 JS 栈/状态契约，视觉变化请在 HarmonyOS / Android（或 iOS 26 及以下 SDK 构建包）核对。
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
              const shouldWaitForUnmount = mode === 'declarative';
              setMode('imperative');
              runWithPreAssertion(async () => {
                if (shouldWaitForUnmount) {
                  // Wait for <StatusBar> unmount & setImmediate(_updatePropsStack) before imperative calls.
                  await sleep(80);
                }
                StatusBar.setStyle(barStyle);
                StatusBar.setHidden(hidden);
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
                  + ios27Note()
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
