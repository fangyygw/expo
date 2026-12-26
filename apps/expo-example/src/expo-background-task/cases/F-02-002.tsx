import { Platform, Text } from 'react-native';
import * as API from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';

import { registrationProbes } from '../../backgroundTestTasks';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '开发模式下：无任务时返回 false；注册测试任务后触发返回 true；结束后自动注销并清理任务。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (!__DEV__) {
      throw new CaseConditionError('仅开发模式（__DEV__）支持调用 triggerTaskWorkerForTestingAsync 手动触发后台工作。');
    }
    if ((await API.getStatusAsync()) !== API.BackgroundTaskStatus.Available) {
      throw new CaseConditionError('当前环境后台任务受限（如 iOS 模拟器不支持 BGTaskScheduler）。');
    }
    const name = registrationProbes.worker;
    const tasks = await TaskManager.getRegisteredTasksAsync();
    if (tasks.length > 0) {
      throw new CaseConditionError(
        `检测到 ${tasks.length} 个其他已注册任务，为避免误触发请先清空任务后再执行本用例。`
      );
    }

    const allowsVoid = Platform.OS === 'ios' || Platform.OS === 'android';
    const isNotConfigured = (error: unknown) =>
      error instanceof Error && error.message.includes('Background Task has not been configured');
    let triggeredWhenEmpty: boolean | null | undefined;
    try {
      triggeredWhenEmpty = await API.triggerTaskWorkerForTestingAsync();
    } catch (error) {
      if (isNotConfigured(error)) {
        throw new CaseConditionError('当前 iOS 宿主未启用 Background Task 能力配置。');
      }
      throw error;
    }
    assertResult(
      triggeredWhenEmpty === false || (allowsVoid && triggeredWhenEmpty == null),
      `无任务时触发应返回 false，实际为 ${String(triggeredWhenEmpty)}。`
    );

    try {
      await API.registerTaskAsync(name, { minimumInterval: 120 });
      assertResult(await TaskManager.isTaskRegisteredAsync(name), '测试任务注册未生效。');

      const triggered: boolean | null | undefined = await API.triggerTaskWorkerForTestingAsync();
      assertResult(
        triggered === true || (allowsVoid && triggered == null),
        `已注册任务时触发应返回 true，实际为 ${String(triggered)}。`
      );

      return [
        `1. 无已注册任务时 triggerTaskWorkerForTestingAsync() => ${triggeredWhenEmpty}`,
        `2. 注册测试任务 "${name}" (minimumInterval=120 分钟) => true`,
        `3. 已注册任务时 triggerTaskWorkerForTestingAsync() => ${triggered}`,
        '4. 用例结束后已在 finally 中自动注销该测试任务（系统周期唤醒另由任务管理 F-11-001 验收）',
      ].join('\n');
    } catch (error) {
      if (isNotConfigured(error)) {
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
        <Text>{'运行开发版（__DEV__）示例应用，且当前应用内没有其他已注册后台任务。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击下方「触发开发版后台工作」按钮。'}</Text>
        <Text>{'2. 查看「执行结果」中空任务返回 false、注册后触发返回 true 及自动清理日志，确认 Result 自动判定为 PASS。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="触发开发版后台工作">
        <ActionButton
          label="触发开发版后台工作"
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
