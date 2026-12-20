import { useState } from 'react';
import * as API from 'expo-router';

import { useCaseResult } from '../../registry';
import { DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { RouterCase, formatStepLog } from '../RouterCase';

const expected =
  'useUnstableGlobalHref() 返回以 /case/ 开头的当前完整路由链接，且路径前缀与 usePathname() 一致。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const href = API.useUnstableGlobalHref();
  const pathname = API.usePathname();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const stepLogs: string[] = [];
    stepLogs.push(`[1] usePathname() = ${pathname}`);
    stepLogs.push(`[2] useUnstableGlobalHref() = ${href}`);
    assertResult(typeof href === 'string' && href.length > 0, 'useUnstableGlobalHref 未返回非空字符串。');
    assertResult(href.startsWith('/case/'), `期望 href 以 /case/ 开头，实际为：${href}`);
    assertResult(href.split('?')[0] === pathname, `期望 href 路径部分与 pathname (${pathname}) 一致，实际为：${href}`);
    stepLogs.push('[3] 断言通过：全局 href 格式及路径前缀与当前路由一致。');
    setLogs(stepLogs);
    return formatStepLog(stepLogs);
  }

  return (
    <RouterCase
      title="读取全局当前链接（useUnstableGlobalHref）"
      precondition="使用项目 Demo，从「路由导航」模块进入本用例页面。"
      steps={[
        '1. 观察「交互测试」区域实时显示的当前 pathname 与全局 href。',
        '2. 点击「读取全局当前链接」按钮执行程序化断言。',
        '3. 查看「执行日志」与下方「Result」，确认自动判定为 PASS。',
      ]}
      expected={expected}
      buttonLabel="读取全局当前链接"
      onRun={() => void run(verify)}
      state={state}
      logs={logs}
    >
      <DataRow label="usePathname()" value={pathname} />
      <DataRow label="useUnstableGlobalHref()" value={href} />
    </RouterCase>
  );
}
