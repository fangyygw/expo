import * as API from 'expo-router';
import { useState } from 'react';

import { useCaseResult } from '../../registry';
import { assertResult } from '../../validation/publicTypes';
import { RouterCase, formatStepLog } from '../RouterCase';

const expected =
  '前置校验确认 Tabs.Protected 导出且 /router-lab-scroll 已注册；打开页面后受保护标签“受保护测试页”隐藏，允许访问的“滚动样例”仍显示。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const sitemap = API.useSitemap();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    assertResult(typeof API.Tabs?.Protected === 'function', 'Tabs.Protected 未导出。');
    assertResult(
      Boolean(sitemap?.children.some((child) => String(child.href).includes('router-lab-scroll'))),
      '路由树中未找到 /router-lab-scroll 样例路由。'
    );
    const stepLogs = [
      '[1] Tabs.Protected 导出校验通过',
      '[2] Sitemap 已确认包含 /router-lab-scroll 样例路由',
      '[3] 正在打开 /router-lab-scroll，请核对“受保护测试页”已隐藏且“滚动样例”仍显示。',
    ];
    setLogs(stepLogs);
    API.router.push('/router-lab-scroll');
    return formatStepLog(stepLogs);
  }

  return (
    <RouterCase
      title="检查禁止标签是否隐藏"
      precondition="使用独立 Demo 路由，从「路由导航」模块进入本用例。"
      steps={[
        '1. 点击「检查禁止标签是否隐藏」，执行前置断言并打开带保护路由的标签页。',
        '2. 目视核对底部标签栏中“受保护测试页”未显示，而“滚动样例”正常显示。',
        '3. 返回本页，在下方「Result」完成人工审核判定。',
      ]}
      expected={expected}
      buttonLabel="检查禁止标签是否隐藏"
      onRun={() => void run(verify)}
      state={state}
      manual
      ready={state.phase === 'success'}
      logs={logs}
    />
  );
}
