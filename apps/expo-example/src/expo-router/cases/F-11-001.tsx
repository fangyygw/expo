import { useRouter, useSitemap } from 'expo-router';
import { useState } from 'react';

import { useCaseResult } from '../../registry';
import { ActionButton } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { RouterCase, formatStepLog } from '../RouterCase';

const expected =
  '前置校验确认 TopTabs 与 SplitView 导出且测试路由已注册；双标签页切换保留计数，分栏页在宽屏并排、窄屏单栏切换，逐级返回可回到本用例。';

export default function NestedNavigators() {
  const router = useRouter();
  const sitemap = useSitemap();
  const { state, run } = useCaseResult();
  const [openedTabs, setOpenedTabs] = useState(false);
  const [openedSplit, setOpenedSplit] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const topTabsMod = require('expo-router/js-top-tabs');
    const splitViewMod = require('expo-router/unstable-split-view');
    assertResult(typeof topTabsMod.TopTabs === 'function', 'expo-router/js-top-tabs 未导出 TopTabs。');
    assertResult(
      typeof splitViewMod.SplitView === 'function' &&
        typeof splitViewMod.SplitView.Column === 'function' &&
        typeof splitViewMod.SplitView.Inspector === 'function',
      'expo-router/unstable-split-view 未完整导出 SplitView / Column / Inspector。'
    );
    const hasTabsRoute = Boolean(sitemap?.children.some((c) => String(c.href).includes('nav-tabs')));
    const hasSplitRoute = Boolean(sitemap?.children.some((c) => String(c.href).includes('nav-split')));
    assertResult(hasTabsRoute && hasSplitRoute, 'Sitemap 缺少 /nav-tabs 或 /nav-split 测试路由。');
    assertResult(openedTabs || openedSplit, '请至少先打开「双标签页」或「分栏页」体验交互后再执行前置核验。');

    const stepLogs = [
      '[1] TopTabs (expo-router/js-top-tabs) 与 SplitView (expo-router/unstable-split-view) 导出校验通过',
      '[2] Sitemap 已注册 /nav-tabs 与 /nav-split',
      `[3] 已体验记录：双标签页=${openedTabs ? '已打开' : '未打开'}，分栏页=${openedSplit ? '已打开' : '未打开'}`,
      '[4] 前置断言通过，进入人工目视复核。',
    ];
    setLogs(stepLogs);
    return formatStepLog(stepLogs);
  }

  return (
    <RouterCase
      title="顶部标签和分栏"
      precondition="设备允许旋转方向，或分别使用窄屏与宽屏设备；从「路由导航」模块进入本用例。"
      steps={[
        '1. 点击「打开双标签页」，在计数页增加计数后切换到路径标签，再切回计数页确认计数保留后返回。',
        '2. 点击「打开分栏页」，在主栏点选 A、B 观察详情变化，旋转屏幕或切换宽窄屏复测后返回。',
        '3. 点击「前置校验并进入人工审核」，确认 Result 进入「待人工审核」后按体验结果判定。',
      ]}
      expected={expected}
      buttonLabel="前置校验并进入人工审核"
      onRun={() => void run(verify)}
      state={state}
      manual
      ready={state.phase === 'success'}
      logs={logs}
      extraActions={
        <>
          <ActionButton
            label="打开双标签页"
            onPress={() => {
              setOpenedTabs(true);
              router.push('/nav-tabs');
            }}
          />
          <ActionButton
            label="打开分栏页"
            onPress={() => {
              setOpenedSplit(true);
              router.push('/nav-split');
            }}
          />
        </>
      }
    />
  );
}
