import * as API from 'expo-router';
import { useState } from 'react';

import { useCaseResult } from '../../registry';
import { assertResult } from '../../validation/publicTypes';
import { RouterCase, formatStepLog } from '../RouterCase';

const expected =
  '前置校验确认 Stack.Screen 导出且当前路由已挂载；顶部原生导航栏显示 options.title 配置的标题“Expo 栈选项”。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const pathname = API.usePathname();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    assertResult(typeof API.Stack?.Screen === 'function', 'Stack.Screen 未导出。');
    assertResult(pathname.startsWith('/case/'), `当前路由异常：${pathname}`);
    const stepLogs = [
      '[1] Stack.Screen 组件导出校验通过',
      `[2] 当前激活路由=${pathname}，已声明 <Stack.Screen options={{ title: "Expo 栈选项" }} />`,
      '[3] 前置断言通过，请目视核对顶部导航栏标题是否显示“Expo 栈选项”。',
    ];
    setLogs(stepLogs);
    return formatStepLog(stepLogs);
  }

  return (
    <RouterCase
      title="核对屏幕选项"
      precondition="使用独立 Demo 路由，从「路由导航」模块进入本用例。"
      steps={[
        '1. 查看当前页顶部原生导航栏标题是否显示为“Expo 栈选项”。',
        '2. 点击「核对屏幕选项」执行前置断言并进入人工审核。',
        '3. 核对无误后在下方「Result」确认人工审核结果。',
      ]}
      expected={expected}
      buttonLabel="核对屏幕选项"
      onRun={() => void run(verify)}
      state={state}
      manual
      ready={state.phase === 'success'}
      logs={logs}
      beforePanels={<API.Stack.Screen options={{ title: 'Expo 栈选项' }} />}
    />
  );
}
