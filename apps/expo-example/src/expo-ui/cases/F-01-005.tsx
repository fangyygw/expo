import { Button, Column, Host, List, ListItem, Row, Switch, Text as UIText } from '@expo/ui';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const SEED_COLORS = ['#007AFF', '#10B981', '#EA580C'] as const;
const expected =
  'Host 正确传递 seedColor / colorScheme / layoutDirection 并回调 onLayoutContent；List 支持 onRefresh 刷新且 ListItem.Leading / Supporting / Trailing 插槽与 colors 正确渲染。';

export default function HostThemeAndListSlotsCase() {
  const { state, run } = useCaseResult();
  const [seedIndex, setSeedIndex] = useState(0);
  const [darkMode, setDarkMode] = useState(false);
  const [rtl, setRtl] = useState(false);
  const [hostSize, setHostSize] = useState<{ width: number; height: number } | null>(null);
  const [switchOn, setSwitchOn] = useState(true);
  const [refreshCount, setRefreshCount] = useState(0);
  const [lastRow, setLastRow] = useState('未点击');

  const seedColor = SEED_COLORS[seedIndex]!;

  async function handleRefresh() {
    await new Promise((resolve) => setTimeout(resolve, 250));
    setRefreshCount((count) => count + 1);
  }

  async function verify() {
    assertResult(
      typeof ListItem.Leading === 'function' &&
        typeof ListItem.Supporting === 'function' &&
        typeof ListItem.Trailing === 'function',
      'ListItem 复合插槽未完整导出'
    );
    await handleRefresh();
    const layoutText = hostSize
      ? `${hostSize.width.toFixed(1)} × ${hostSize.height.toFixed(1)}`
      : '尚未回调';
    assertResult(
      hostSize !== null && hostSize.width > 0 && hostSize.height > 0,
      'Host onLayoutContent 未返回有效尺寸'
    );
    return (
      `seedColor=${seedColor} · colorScheme=${darkMode ? 'dark' : 'light'} · dir=${rtl ? 'RTL' : 'LTR'}\n` +
      `onLayoutContent=${layoutText}\n` +
      `ListItem 插槽导出完整 · 已执行 onRefresh 刷新校验 · 最近点击=${lastRow}`
    );
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'在真机或模拟器上运行示例应用（iOS / Android / HarmonyOS）。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 切换 seedColor（蓝/绿/橙）、深浅色主题与 RTL 方向，确认 Host 内部按钮、开关、文字颜色与布局方向同步变化。'}
          </Text>
          <Text style={styles.text}>
            {'2. 下拉下方 List（或点击「验证主题与刷新」）确认刷新计数递增，点击 ListItem 检查 Leading / Supporting / Trailing 插槽与自定义 colors。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="Host 主题与布局属性">
        <ActionRow>
          <ActionButton
            label={`切换主题色 (${seedColor})`}
            tone="secondary"
            onPress={() => setSeedIndex((i) => (i + 1) % SEED_COLORS.length)}
          />
          <ActionButton
            label={darkMode ? '切回浅色' : '切换深色'}
            tone="secondary"
            onPress={() => setDarkMode((prev) => !prev)}
          />
          <ActionButton
            label={rtl ? '切回 LTR' : '切换 RTL'}
            tone="secondary"
            onPress={() => setRtl((prev) => !prev)}
          />
        </ActionRow>
        <Host
          seedColor={seedColor}
          colorScheme={darkMode ? 'dark' : 'light'}
          layoutDirection={rtl ? 'rightToLeft' : 'leftToRight'}
          matchContents={{ vertical: true }}
          style={[styles.themeHost, { backgroundColor: darkMode ? '#18181B' : '#F8FAFC' }]}
          onLayoutContent={(e) => setHostSize(e.nativeEvent)}>
          <Column spacing={10}>
            <UIText>{`当前主题：${darkMode ? '深色' : '浅色'} · ${rtl ? 'RTL' : 'LTR'} · ${seedColor}`}</UIText>
            <Row alignment="center" spacing={8}>
              <Button label="主题填充按钮" onPress={() => setSwitchOn((v) => !v)} />
              <Button
                variant="outlined"
                label="主题描边"
                onPress={() => setSwitchOn((v) => !v)}
              />
            </Row>
            <Switch label="跟随 seedColor 开关" value={switchOn} onValueChange={setSwitchOn} />
          </Column>
        </Host>
        <DataRow
          label="onLayoutContent"
          value={hostSize ? `${hostSize.width.toFixed(1)} × ${hostSize.height.toFixed(1)}` : '待测量'}
        />
      </Panel>
      <Panel eyebrow="交互测试" title="List 下拉刷新与 ListItem 插槽">
        <Host
          seedColor={seedColor}
          colorScheme={darkMode ? 'dark' : 'light'}
          style={styles.listHost}>
          <List onRefresh={handleRefresh}>
            <ListItem
              colors={{
                containerColor: darkMode ? '#27272A' : '#EFF6FF',
                contentColor: darkMode ? '#FFFFFF' : '#1E3A8A',
                supportingContentColor: darkMode ? '#D4D4D8' : '#3B82F6',
                leadingContentColor: seedColor,
                trailingContentColor: seedColor,
              }}
              onPress={() => setLastRow('复合插槽项')}>
              <ListItem.Leading>★</ListItem.Leading>
              复合插槽标题
              <ListItem.Supporting>支持下拉刷新与自定义 colors</ListItem.Supporting>
              <ListItem.Trailing>详情 ›</ListItem.Trailing>
            </ListItem>
            <ListItem
              leading="●"
              trailing="›"
              supportingText="简写 props 模式"
              onPress={() => setLastRow('简写 props 项')}>
              简写插槽标题
            </ListItem>
          </List>
        </Host>
        <DataRow label="刷新计数" value={String(refreshCount)} />
        <DataRow label="最近点击行" value={lastRow} />
        <ActionButton
          label="验证主题与刷新"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} manual ready={state.phase === 'success'} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
  themeHost: { borderRadius: 10, padding: 12, width: '100%' },
  listHost: { height: 156, width: '100%' },
});
