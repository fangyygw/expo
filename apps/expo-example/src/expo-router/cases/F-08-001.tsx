import * as API from 'expo-router';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { useCaseResult } from '../../registry';
import { ActionButton, DataRow, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { RouterCase, formatStepLog } from '../RouterCase';

// Android's Compose toolbar renders an IconButton only with an image source.
const addIcon = Platform.OS === 'android' ? require('../../../assets/image/toolbar-add.png') : undefined;
const menuIcon = Platform.OS === 'android' ? require('../../../assets/image/toolbar-more.png') : undefined;

const expected =
  '前置组件导出与交互计数断言通过；顶部右侧工具栏及底部悬浮工具栏（含按钮、徽标、菜单项与分隔 Spacer）在鸿蒙端可见且可点击。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [showBottomBar, setShowBottomBar] = useState(true);
  const [headerClicks, setHeaderClicks] = useState(0);
  const [bottomClicks, setBottomClicks] = useState(0);
  const [lastMenuAction, setLastMenuAction] = useState('未触发');
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const stepLogs: string[] = [];
    const toolbar = API.Stack.Toolbar;
    assertResult(typeof toolbar === 'function', 'Stack.Toolbar 未导出。');
    assertResult(typeof toolbar.Button === 'function', 'Stack.Toolbar.Button 未导出。');
    assertResult(typeof toolbar.Menu === 'function', 'Stack.Toolbar.Menu 未导出。');
    assertResult(typeof toolbar.MenuAction === 'function', 'Stack.Toolbar.MenuAction 未导出。');
    assertResult(typeof toolbar.Spacer === 'function', 'Stack.Toolbar.Spacer 未导出。');
    assertResult(typeof toolbar.View === 'function', 'Stack.Toolbar.View 未导出。');
    assertResult(typeof toolbar.Label === 'function', 'Stack.Toolbar.Label 未导出。');
    assertResult(typeof toolbar.Badge === 'function', 'Stack.Toolbar.Badge 未导出。');
    stepLogs.push('[1] Stack.Toolbar 及其子组件（Button/Menu/MenuAction/Spacer/View/Label/Badge）导出完整');
    stepLogs.push(
      `[2] 当前交互记录：顶栏按钮点击=${headerClicks} 次，底栏按钮点击=${bottomClicks} 次，菜单动作=${lastMenuAction}`
    );
    assertResult(
      headerClicks + bottomClicks > 0 || lastMenuAction !== '未触发',
      '请先点击顶部右侧或底部悬浮工具栏中的任意按钮/菜单项，再执行前置校验。'
    );
    stepLogs.push('[3] 前置断言通过：已捕获工具栏交互事件，进入人工目视复核。');
    setLogs(stepLogs);
    return formatStepLog(stepLogs);
  }

  return (
    <>
      <RouterCase
        title="Stack.Toolbar 顶部与底部工具栏"
        precondition="使用项目 Demo，从「路由导航」模块进入本用例页面。"
        steps={[
          '1. 观察顶部导航栏右侧的「+1」按钮与「菜单」触发器，以及屏幕底部的悬浮工具栏。',
          '2. 点击顶栏「+1」或底栏「底栏按钮」，或打开「菜单」点选任意菜单项，确认下方计数器实时更新。',
          '3. 点击「前置校验并进入人工审核」，确认 Result 进入「待人工审核」后按实际视觉效果判定。',
        ]}
        expected={expected}
        buttonLabel="前置校验并进入人工审核"
        onRun={() => void run(verify)}
        state={state}
        manual
        ready={state.phase === 'success'}
        logs={logs}
        beforePanels={
          <>
            <API.Stack.Toolbar placement="right">
              <API.Stack.Toolbar.Button icon={addIcon} accessibilityLabel="顶栏加一" onPress={() => setHeaderClicks((n) => n + 1)}>
                <API.Stack.Toolbar.Label>+1</API.Stack.Toolbar.Label>
                <API.Stack.Toolbar.Badge>{String(headerClicks)}</API.Stack.Toolbar.Badge>
              </API.Stack.Toolbar.Button>
              <API.Stack.Toolbar.Menu icon={menuIcon} title="工具栏菜单">
                <API.Stack.Toolbar.Label>菜单</API.Stack.Toolbar.Label>
                <API.Stack.Toolbar.MenuAction onPress={() => setLastMenuAction('刷新')}>
                  刷新
                </API.Stack.Toolbar.MenuAction>
                <API.Stack.Toolbar.MenuAction destructive onPress={() => setLastMenuAction('重置')}>
                  重置
                </API.Stack.Toolbar.MenuAction>
              </API.Stack.Toolbar.Menu>
            </API.Stack.Toolbar>
            {showBottomBar ? (
              <API.Stack.Toolbar placement="bottom">
                <API.Stack.Toolbar.Button icon={addIcon} accessibilityLabel="底栏按钮" onPress={() => setBottomClicks((n) => n + 1)}>
                  <API.Stack.Toolbar.Label>底栏按钮</API.Stack.Toolbar.Label>
                </API.Stack.Toolbar.Button>
                <API.Stack.Toolbar.Spacer width={12} />
                <API.Stack.Toolbar.View>
                  <View style={styles.pill}>
                    <Text style={styles.pillText}>点击 {bottomClicks}</Text>
                  </View>
                </API.Stack.Toolbar.View>
              </API.Stack.Toolbar>
            ) : null}
          </>
        }
        extraActions={
          <ActionButton
            label={showBottomBar ? '隐藏底部悬浮工具栏' : '显示底部悬浮工具栏'}
            onPress={() => setShowBottomBar((v) => !v)}
          />
        }
      >
        <DataRow label="顶栏按钮点击次数" value={String(headerClicks)} />
        <DataRow label="底栏按钮点击次数" value={String(bottomClicks)} />
        <DataRow label="最近触发菜单动作" value={lastMenuAction} />
      </RouterCase>
      {showBottomBar ? <View style={styles.bottomSpacer} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  bottomSpacer: {
    height: 84,
  },
  pill: {
    backgroundColor: palette.signalSoft,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pillText: {
    color: palette.signal,
    fontSize: 12,
    fontWeight: '600',
  },
});
