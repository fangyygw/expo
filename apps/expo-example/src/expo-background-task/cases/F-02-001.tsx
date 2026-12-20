import { Text } from 'react-native';
import * as API from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';

import { registrationProbes } from '../../backgroundTestTasks';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '注册后 isTaskRegisteredAsync 为 true 且可回读参数，调用 unregisterTaskAsync 后变为 false 且参数清空。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (!(await TaskManager.isAvailableAsync())) {
      throw new CaseConditionError('当前宿主不支持任务调度。');
    }
    if ((await API.getStatusAsync()) !== API.BackgroundTaskStatus.Available) {
      throw new CaseConditionError('当前环境后台任务受限（如 iOS 模拟器不支持 BGTaskScheduler）。');
    }
    const name = registrationProbes.worker;
    if (await TaskManager.isTaskRegisteredAsync(name)) {
      throw new CaseConditionError('专用测试任务当前正在使用中，请先注销后再执行。');
    }
    try {
      await API.registerTaskAsync(name, { minimumInterval: 120 });
      const registered = await TaskManager.isTaskRegisteredAsync(name);
      assertResult(registered === true, '测试任务未能成功注册。');

      const optionsBefore = await TaskManager.getTaskOptionsAsync<{ minimumInterval?: number }>(name);
      assertResult(
        optionsBefore?.minimumInterval === 120,
        `注册参数 minimumInterval 期望 120，实际为 ${String(optionsBefore?.minimumInterval)}。`
      );

      await API.unregisterTaskAsync(name);
      const afterUnregister = await TaskManager.isTaskRegisteredAsync(name);
      assertResult(afterUnregister === false, '注销后仍显示已注册。');

      const optionsAfter = await TaskManager.getTaskOptionsAsync<Record<string, unknown> | null>(name);
      assertResult(optionsAfter === null, '注销后仍残留任务参数。');

      // 重复注销已移除任务应保持幂等不崩溃
      await API.unregisterTaskAsync(name);

      return [
        `1. registerTaskAsync("${name}", { minimumInterval: 120 }) => registered=${registered}, options=${JSON.stringify(optionsBefore)}`,
        `2. unregisterTaskAsync("${name}") => registered=${afterUnregister}`,
        '3. getTaskOptionsAsync => null，重复注销幂等无异常',
      ].join('\n');
    } catch (error) {
      if (
        error instanceof Error &&
        error.message.includes('Background Task has not been configured')
      ) {
        throw new CaseConditionError('当前 iOS 宿主未启用 Background Task 能力配置。');
      }
      throw error;
    } finally {
      if (await TaskManager.isTaskRegisteredAsync(name)) {
        await API.unregisterTaskAsync(name);
      }
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'已安装启用 expo-background-task 原生模块的示例应用，且专用测试任务未被占用。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击下方「注销指定测试任务」按钮。'}</Text>
        <Text>{'2. 查看「执行结果」中的状态流转（true → false）与参数清理日志，确认 Result 自动判定为 PASS。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="注销指定测试任务">
        <ActionButton
          label="注销指定测试任务"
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
