import {
  StatusBar,
  setStatusBarHidden,
  setStatusBarStyle,
  type StatusBarAnimation,
  type StatusBarStyle,
} from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Appearance, Platform, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { statusBarSpecStyles } from '../StatusBarCase';
import { statusBarCases } from '../config';
import { expectedBarStyleFor, readRNBarStyle, readRNHidden, restoreDefaultStatusBar } from '../helpers';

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

  function recordAction(summary: string) {
    void run(() => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS 状态栏视觉表现。');
      }
      return summary;
    });
  }

  function applyStyle(nextStyle: StatusBarStyle) {
    setBarStyle(nextStyle);
    const mapped = expectedBarStyleFor(nextStyle);
    if (mode === 'imperative') {
      StatusBar.setStyle(nextStyle, animated);
      recordAction(`命令式 StatusBar.setStyle("${nextStyle}", ${String(animated)}) -> ${readRNBarStyle()}`);
    } else {
      recordAction(`声明式 <StatusBar style="${nextStyle}" hidden={${String(hidden)}} />（预期 ${mapped}）`);
    }
  }

  function applyHidden(nextHidden: boolean) {
    setHidden(nextHidden);
    if (mode === 'imperative') {
      StatusBar.setHidden(nextHidden, animation);
      recordAction(`命令式 StatusBar.setHidden(${String(nextHidden)}, "${animation}") -> hidden=${String(readRNHidden())}`);
    } else {
      recordAction(`声明式 <StatusBar style="${barStyle}" hidden={${String(nextHidden)}} />`);
    }
  }

  function applyLegacyAliases() {
    setMode('imperative');
    setStatusBarStyle(barStyle, animated);
    setStatusBarHidden(hidden, animation);
    recordAction(
      `已通过别名 setStatusBarStyle("${barStyle}") / setStatusBarHidden(${String(hidden)}) 应用，当前 barStyle=${readRNBarStyle()}，hidden=${String(readRNHidden())}`
    );
  }

  function resetAll() {
    setBarStyle('auto');
    setHidden(false);
    setAnimated(true);
    setAnimation('fade');
    restoreDefaultStatusBar();
    recordAction(`已恢复默认状态：style=auto（${expectedBarStyleFor('auto')}），hidden=false`);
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
          本页面处于浅色背景（#F2F2F7），切换为 light 时浅色文字在浅底上会变淡，可直观区分 light 与 dark 效果；离开页面时会自动恢复默认可见与 auto 样式。
        </Note>
        <ActionRow>
          <ActionButton
            label="声明式组件"
            tone={mode === 'declarative' ? 'primary' : 'secondary'}
            onPress={() => {
              setMode('declarative');
              recordAction(`已切换到声明式 <StatusBar> 模式（style=${barStyle}, hidden=${String(hidden)}）`);
            }}
          />
          <ActionButton
            label="命令式 API"
            tone={mode === 'imperative' ? 'primary' : 'secondary'}
            onPress={() => {
              setMode('imperative');
              StatusBar.setStyle(barStyle, animated);
              StatusBar.setHidden(hidden, animation);
              recordAction(`已切换到命令式模式并同步应用 style=${barStyle}, hidden=${String(hidden)}`);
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
