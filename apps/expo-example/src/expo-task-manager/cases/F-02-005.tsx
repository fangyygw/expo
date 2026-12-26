import { Text } from 'react-native';
import * as BackgroundFetch from 'expo-background-fetch';
import * as BackgroundTask from 'expo-background-task';
import * as API from 'expo-task-manager';

import { registrationProbes } from '../../backgroundTestTasks';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '仅当当前无其他已注册任务时执行：注册 2 个测试任务后调用 unregisterAllTasksAsync，清单数量从 2 变为 0。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (!(await API.isAvailableAsync())) {
      throw new CaseConditionError('当前宿主不支持后台任务管理。');
    }
    const existing = await API.getRegisteredTasksAsync();
    if (existing.length > 0) {
      throw new CaseConditionError(
        `检测到 ${existing.length} 个其他已注册任务（${existing.map((t) => t.taskName).join(', ')}）。为避免误删，请先清空任务后再运行本用例。`
      );
    }

    const workerName = registrationProbes.worker;
    const fetchName = registrationProbes.fetch;
    try {
      await BackgroundTask.registerTaskAsync(workerName, { minimumInterval: 120 });
      await BackgroundFetch.registerTaskAsync(fetchName, { minimumInterval: 7200 });
      const workerReg = await API.isTaskRegisteredAsync(workerName);
      const fetchReg = await API.isTaskRegisteredAsync(fetchName);
      const expectedCount = (workerReg ? 1 : 0) + (fetchReg ? 1 : 0);
      const before = await API.getRegisteredTasksAsync();
      assertResult(
        expectedCount >= 1 && before.length === expectedCount,
        `期望已注册 ${expectedCount} 个测试任务（worker=${workerReg}, fetch=${fetchReg}），实际为 ${before.length} 个。`
      );

      await API.unregisterAllTasksAsync();
      const after = await API.getRegisteredTasksAsync();
      assertResult(after.length === 0, `unregisterAllTasksAsync 后仍剩余 ${after.length} 个任务。`);

      return [
        `1. 尝试注册 2 个测试任务：worker=${workerReg}, fetch=${fetchReg}`,
        `2. 清空前任务数量：${before.length}`,
        '3. 调用 unregisterAllTasksAsync() 完成',
        `4. 清空后任务数量：${after.length}`,
      ].join('\n');
    } finally {
      if (await API.isTaskRegisteredAsync(workerName)) {
        await API.unregisterTaskAsync(workerName);
      }
      if (await API.isTaskRegisteredAsync(fetchName)) {
        await API.unregisterTaskAsync(fetchName);
      }
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'已安装包含后台任务模块的示例应用，且当前应用内没有其他已注册任务（如有其他任务将进入「条件不满足」以避免误删）。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击下方「清理独立的测试任务清单」按钮。'}</Text>
        <Text>{'2. 查看「执行结果」中任务数量从 2 → 0 的步骤日志，确认 Result 自动判定为 PASS。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="清理独立的测试任务清单">
        <ActionButton
          label="清理独立的测试任务清单"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
