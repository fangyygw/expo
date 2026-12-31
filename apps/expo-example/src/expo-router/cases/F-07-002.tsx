import * as API from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useCaseResult } from '../../registry';
import { ActionButton, DataRow, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { RouterCase, formatStepLog } from '../RouterCase';

const expected =
  '嵌套 ThemeProvider 可在 DefaultTheme 与 DarkTheme 间实时切换，且 LocaleProvider、ErrorBoundary、SuspenseFallback、Unmatched、Sitemap、Redirect 均正常导出。';

function NestedThemePreview({ onRead }: { onRead: (dark: boolean, bg: string) => void }) {
  const theme = API.useTheme();
  return (
    <View
      style={[
        styles.previewBox,
        {
          backgroundColor: theme.colors.card,
          borderColor: theme.colors.border,
        },
      ]}
    >
      <Text style={[styles.previewTitle, { color: theme.colors.text }]}>
        嵌套 ThemeProvider 预览：{theme.dark ? 'DarkTheme' : 'DefaultTheme'}
      </Text>
      <Text style={[styles.previewSub, { color: theme.colors.primary }]}>
        primary={String(theme.colors.primary)} · background={String(theme.colors.background)}
      </Text>
      <ActionButton
        label="记录当前嵌套主题"
        onPress={() => onRead(theme.dark, String(theme.colors.background))}
      />
    </View>
  );
}

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [useDark, setUseDark] = useState(true);
  const [direction, setDirection] = useState<'ltr' | 'rtl'>('ltr');
  const [observed, setObserved] = useState<string>('尚未点击记录');
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const stepLogs: string[] = [];
    assertResult(API.DefaultTheme.dark === false && API.DarkTheme.dark === true, 'DefaultTheme / DarkTheme 暗色标识异常。');
    assertResult(
      API.DefaultTheme.colors.background !== API.DarkTheme.colors.background,
      'DefaultTheme 与 DarkTheme 背景色相同。'
    );
    stepLogs.push(
      `[1] DefaultTheme(bg=${String(API.DefaultTheme.colors.background)}) vs DarkTheme(bg=${String(API.DarkTheme.colors.background)}) 校验通过`
    );

    const exportedComponents: [string, unknown][] = [
      ['ThemeProvider', API.ThemeProvider],
      ['LocaleProvider', API.LocaleProvider],
      ['ErrorBoundary', API.ErrorBoundary],
      ['SuspenseFallback', API.SuspenseFallback],
      ['Unmatched', API.Unmatched],
      ['Sitemap', API.Sitemap],
      ['Redirect', API.Redirect],
      ['ExpoRoot', API.ExpoRoot],
    ];
    for (const [name, ref] of exportedComponents) {
      assertResult(typeof ref === 'function' || typeof ref === 'object', `公开组件 ${name} 未导出。`);
    }
    stepLogs.push(
      `[2] 全部 ${exportedComponents.length} 个主题/布局/内置视图组件导出正常：${exportedComponents.map(([n]) => n).join(', ')}`
    );
    stepLogs.push(`[3] 当前嵌套配置：theme=${useDark ? 'DarkTheme' : 'DefaultTheme'}，direction=${direction}`);
    setLogs(stepLogs);
    return formatStepLog(stepLogs);
  }

  return (
    <RouterCase
      title="ThemeProvider / LocaleProvider 与内置视图"
      precondition="使用项目 Demo，从「路由导航」模块进入本用例页面。"
      steps={[
        '1. 点击「切为 DefaultTheme」/「切为 DarkTheme」观察下方预览卡片在 DarkTheme 与 DefaultTheme 之间切换（可点击「记录当前嵌套主题」记录当前主题）。',
        '2. 可点击「切换方向（当前 LTR）」/「切换方向（当前 RTL）」测试 LocaleProvider 包裹无异常。',
        '3. 点击「校验主题与内置视图导出」，确认 Result 自动判定为 PASS。',
      ]}
      expected={expected}
      buttonLabel="校验主题与内置视图导出"
      onRun={() => void run(verify)}
      state={state}
      logs={logs}
      extraActions={
        <View style={styles.row}>
          <ActionButton
            label={useDark ? '切为 DefaultTheme' : '切为 DarkTheme'}
            onPress={() => setUseDark((prev) => !prev)}
          />
          <ActionButton
            label={`切换方向（当前 ${direction.toUpperCase()}）`}
            onPress={() => setDirection((prev) => (prev === 'ltr' ? 'rtl' : 'ltr'))}
          />
        </View>
      }
    >
      <API.LocaleProvider direction={direction}>
        <API.ThemeProvider value={useDark ? API.DarkTheme : API.DefaultTheme}>
          <NestedThemePreview
            onRead={(dark, bg) => setObserved(`${dark ? 'DarkTheme' : 'DefaultTheme'} (${bg})`)}
          />
        </API.ThemeProvider>
      </API.LocaleProvider>
      <DataRow label="最近记录主题" value={observed} />
    </RouterCase>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: 8,
  },
  previewBox: {
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
    padding: 12,
  },
  previewTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  previewSub: {
    fontSize: 12,
  },
});
