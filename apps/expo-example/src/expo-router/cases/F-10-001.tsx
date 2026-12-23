import * as API from 'expo-router';
import { useState } from 'react';

import { useCaseResult } from '../../registry';
import { assertResult } from '../../validation/publicTypes';
import { RouterCase, formatStepLog } from '../RouterCase';

const expected =
  '主入口原语（Navigator/Slot/ExperimentalStack/Badge/Icon/Label/VectorIcon/unstable_integrateWithRouter）及 11 个公开子入口模块全部可加载且导出结构正确。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const stepLogs: string[] = [];

    const coreChecks: [string, boolean][] = [
      ['Navigator', typeof API.Navigator === 'function' && typeof API.Navigator.Screen === 'function'],
      ['Slot', typeof API.Slot === 'function'],
      ['ExperimentalStack', typeof API.ExperimentalStack === 'function'],
      ['Badge', typeof API.Badge === 'function'],
      ['Icon', typeof API.Icon === 'function'],
      ['Label', typeof API.Label === 'function'],
      ['VectorIcon', typeof API.VectorIcon === 'function'],
      ['unstable_integrateWithRouter', typeof API.unstable_integrateWithRouter === 'function'],
    ];
    for (const [name, ok] of coreChecks) {
      assertResult(ok, `主入口导出 ${name} 缺失或类型异常。`);
    }
    stepLogs.push(`[1] 主入口 ${coreChecks.length} 项原语/布局导出校验通过`);

    const stackSub = require('expo-router/stack');
    const tabsSub = require('expo-router/tabs');
    const jsStackSub = require('expo-router/js-stack');
    const jsTabsSub = require('expo-router/js-tabs');
    const jsTopTabsSub = require('expo-router/js-top-tabs');
    const drawerSub = require('expo-router/drawer');
    const uiSub = require('expo-router/ui');
    const nativeStackSub = require('expo-router/native-stack');
    const nativeTabsSub = require('expo-router/unstable-native-tabs');
    const splitViewSub = require('expo-router/unstable-split-view');
    const rnSub = require('expo-router/react-navigation');

    const subpathChecks: [string, boolean][] = [
      ['expo-router/stack', stackSub.Stack === API.Stack],
      ['expo-router/tabs', tabsSub.Tabs === API.Tabs],
      ['expo-router/js-stack', typeof jsStackSub.Stack === 'function' && typeof jsStackSub.Stack.Screen === 'function'],
      ['expo-router/js-tabs', jsTabsSub.Tabs === API.Tabs],
      ['expo-router/js-top-tabs', typeof jsTopTabsSub.TopTabs === 'function' && typeof jsTopTabsSub.TopTabs.Screen === 'function'],
      [
        'expo-router/drawer',
        drawerSub.default === drawerSub.Drawer &&
          (typeof drawerSub.Drawer === 'function' ||
            (drawerSub.Drawer?.$$typeof === Symbol.for('react.forward_ref') &&
              typeof drawerSub.Drawer.render === 'function')) &&
          typeof drawerSub.Drawer.Screen === 'function' &&
          typeof drawerSub.useDrawerStatus === 'function',
      ],
      ['expo-router/ui', typeof uiSub.Tabs === 'function' && typeof uiSub.TabList === 'function' && typeof uiSub.TabSlot === 'function' && typeof uiSub.TabTrigger === 'function'],
      ['expo-router/native-stack', typeof nativeStackSub.createNativeStackNavigator === 'function'],
      ['expo-router/unstable-native-tabs', typeof nativeTabsSub.NativeTabs === 'function' && typeof nativeTabsSub.NativeTabTrigger === 'function'],
      ['expo-router/unstable-split-view', typeof splitViewSub.SplitView === 'function' && typeof splitViewSub.SplitView.Column === 'function' && typeof splitViewSub.SplitView.Inspector === 'function'],
      ['expo-router/react-navigation', typeof rnSub.CommonActions?.navigate === 'function'],
    ];

    for (const [entry, ok] of subpathChecks) {
      assertResult(ok, `子入口 ${entry} 导出缺失或结构异常。`);
    }
    stepLogs.push(`[2] 全部 ${subpathChecks.length} 个公开子入口加载及关键符号核验通过：`);
    stepLogs.push(`    ${subpathChecks.map(([entry]) => entry).join(', ')}`);

    setLogs(stepLogs);
    return formatStepLog(stepLogs);
  }

  return (
    <RouterCase
      title="核验全量子入口与导航原语导出"
      precondition="使用项目 Demo，从「路由导航」模块进入本用例页面。"
      steps={[
        '1. 点击「核验全部子入口与原语」。',
        '2. 查看「执行日志」逐项核对主入口原语与 11 个子入口模块的加载结果。',
        '3. 确认下方「Result」自动判定为 PASS。',
      ]}
      expected={expected}
      buttonLabel="核验全部子入口与原语"
      onRun={() => void run(verify)}
      state={state}
      logs={logs}
    />
  );
}
