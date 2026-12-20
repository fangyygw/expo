import * as API from 'expo-router';
import { useRef, useState } from 'react';

import { useCaseResult } from '../../registry';
import { DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { RouterCase, formatStepLog } from '../RouterCase';

const expected =
  '调用 router.setParams({ probe: "中文 a+b" }) 后，useLocalSearchParams 回读原样中文、空格和加号，并在完成后自动清理测试参数。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const router = API.useRouter();
  const { probe } = API.useLocalSearchParams<{ probe?: string }>();
  const latest = useRef(probe);
  latest.current = probe;
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const stepLogs: string[] = [];
    const expectedValue = '中文 a+b';
    stepLogs.push(`[1] 初始 probe = ${String(latest.current ?? 'undefined')}`);
    try {
      router.setParams({ probe: expectedValue });
      stepLogs.push(`[2] 已调用 router.setParams({ probe: "${expectedValue}" })`);
      for (let tick = 0; tick < 20 && latest.current !== expectedValue; tick++) {
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      assertResult(
        latest.current === expectedValue,
        `useLocalSearchParams 未读到更新后的参数，期望="${expectedValue}"，实际="${String(latest.current)}"。`
      );
      stepLogs.push(`[3] 回读成功：probe = "${latest.current}"`);
      return formatStepLog(stepLogs);
    } finally {
      router.setParams({ probe: undefined });
      stepLogs.push('[4] finally 已清理临时查询参数 probe');
      setLogs([...stepLogs]);
    }
  }

  return (
    <RouterCase
      title="观察 useLocalSearchParams"
      precondition="使用项目 Demo，从「路由导航」模块进入本用例页面。"
      steps={[
        '1. 点击「观察 useLocalSearchParams」。',
        '2. 用例会自动写入包含中文、空格和加号的查询参数并校验 Hook 回读结果。',
        '3. 查看「执行日志」与下方「Result」，确认自动判定为 PASS。',
      ]}
      expected={expected}
      buttonLabel="观察 useLocalSearchParams"
      onRun={() => void run(verify)}
      state={state}
      logs={logs}
    >
      <DataRow label="当前 local probe" value={probe ?? '无'} />
    </RouterCase>
  );
}
