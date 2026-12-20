import { useState } from 'react';
import * as API from 'expo-router';

import { CaseConditionError, useCaseResult } from '../../registry';
import { assertResult } from '../../validation/publicTypes';
import { RouterCase } from '../RouterCase';

const expected =
  '不静默通过、不崩溃：明确捕获上游 SDK 57 客户端路由未实现异常（not implemented），Result 标记为「条件不满足」并给出原因说明。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify(): Promise<never> {
    const stepLogs: string[] = [];
    assertResult(typeof API.router.reload === 'function', 'router.reload 方法未导出。');
    stepLogs.push('[1] 校验 typeof router.reload === "function" 通过');

    let caughtMessage = '';
    try {
      API.router.reload();
    } catch (error) {
      caughtMessage = error instanceof Error ? error.message : String(error);
    }

    assertResult(
      caughtMessage.toLowerCase().includes('not implemented'),
      `期望 router.reload() 抛出未实现错误，实际结果：${caughtMessage || '未抛出异常'}`
    );
    stepLogs.push(`[2] 捕获预期异常：${caughtMessage}`);
    stepLogs.push('[3] 说明：上游 Expo SDK 57 在 Android / iOS / Harmony 客户端路由中均尚未实现 reload()。');
    setLogs(stepLogs);

    throw new CaseConditionError(
      `上游 SDK 57 客户端路由暂未实现 router.reload()（跨平台统一行为），已捕获预期错误（${caughtMessage}）且应用未崩溃。`
    );
  }

  return (
    <RouterCase
      title="核验 router.reload 未实现边界"
      precondition="使用项目 Demo，从「路由导航」模块进入本用例页面。"
      steps={[
        '1. 点击「验证 router.reload 边界行为」。',
        '2. 观察「执行日志」中捕获到的上游错误信息，确认页面未崩溃。',
        '3. 确认「Result」显示「条件不满足」并明确说明上游未实现原因。',
      ]}
      expected={expected}
      buttonLabel="验证 router.reload 边界行为"
      onRun={() => void run(verify)}
      state={state}
      logs={logs}
    />
  );
}
