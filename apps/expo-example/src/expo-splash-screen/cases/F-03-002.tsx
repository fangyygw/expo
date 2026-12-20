import * as SplashScreen from 'expo-splash-screen';
import type { SplashScreenOptions } from 'expo-splash-screen';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { splashSpecStyles } from '../SplashScreenCase';
import { splashScreenCases } from '../config';
import { DEFAULT_SPLASH_OPTIONS, assertCondition, getSplashNativeModule } from '../helpers';

type Preset = {
  id: 'slow' | 'instant' | 'default';
  label: string;
  options: Required<SplashScreenOptions>;
  tone: 'primary' | 'secondary';
  summary: string;
};

const PRESETS: readonly Preset[] = [
  {
    id: 'slow',
    label: '慢速淡出（1200ms）',
    options: { duration: 1200, fade: true },
    tone: 'primary',
    summary: 'duration=1200ms, fade=true',
  },
  {
    id: 'instant',
    label: '无动画立即隐藏（0ms）',
    options: { duration: 0, fade: false },
    tone: 'secondary',
    summary: 'duration=0ms, fade=false',
  },
  {
    id: 'default',
    label: '恢复默认（400ms 淡出）',
    options: DEFAULT_SPLASH_OPTIONS,
    tone: 'secondary',
    summary: 'duration=400ms, fade=true（默认）',
  },
];

export default function SplashReloadFadeCase() {
  const spec = splashScreenCases['F-03-002'];
  const { state, run } = useCaseResult();
  const [applied, setApplied] = useState<string>('duration=400ms, fade=true（默认）');
  const [history, setHistory] = useState<string[]>([]);

  function applyPreset(preset: Preset) {
    void run(() => {
      assertCondition(getSplashNativeModule() !== null, '未检测到 ExpoSplashScreen 原生模块。');
      SplashScreen.setOptions(preset.options);
      setApplied(preset.summary);
      const entry = `已应用 ${preset.label}（${preset.summary}）`;
      const nextHistory = [...history, `[${history.length + 1}] ${entry}`];
      setHistory(nextHistory);
      return `${nextHistory.join('\n')}\n请打开开发菜单触发 Reload，观察启动画面隐藏动画差异。`;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={splashSpecStyles.specBlock}>
          <Text style={splashSpecStyles.specHeading}>前置条件</Text>
          <Text style={splashSpecStyles.specText}>{spec.precondition}</Text>
        </View>
        <View style={splashSpecStyles.specBlock}>
          <Text style={splashSpecStyles.specHeading}>测试步骤</Text>
          <Text style={splashSpecStyles.specText}>{spec.steps}</Text>
        </View>
        <View style={splashSpecStyles.specBlock}>
          <Text style={splashSpecStyles.specHeading}>预期结果</Text>
          <Text style={splashSpecStyles.specText}>{spec.expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={spec.title}>
        <Note>
          HarmonyOS 端 SplashScreenModule 会将 setOptions 的 duration/fade 持久化在模块静态状态中，开发菜单触发 Reload 重建 JS 实例后仍会按最新选项执行隐藏动画。
        </Note>
        <ActionRow>
          {PRESETS.map(preset => (
            <ActionButton
              key={preset.id}
              label={preset.label}
              tone={preset.tone}
              disabled={state.phase === 'running'}
              onPress={() => applyPreset(preset)}
            />
          ))}
        </ActionRow>
        <DataRow label="最近一次应用的选项" value={applied} />
        {state.output ? (
          <View style={splashSpecStyles.logBox}>
            <Text style={splashSpecStyles.logHeading}>操作日志</Text>
            <Text selectable style={splashSpecStyles.logText}>{state.output}</Text>
          </View>
        ) : null}
      </Panel>
      <Panel eyebrow="Result">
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
