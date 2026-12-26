import { Text } from 'react-native';
import * as API from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';

import { registrationProbes } from '../../backgroundTestTasks';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '注册后 isTaskRegisteredAsync 为 true，调用 unregisterTaskAsync 后变为 false 且任务参数清空。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (!(await TaskManager.isAvailableAsync())) {
      throw new CaseConditionError('当前宿主不支持任务调度。');
    }
    const name = registrationProbes.fetch;
    if (await TaskManager.isTaskRegisteredAsync(name)) {
      throw new CaseConditionError('专用测试任务当前正在使用中，请先注销后再执行。');
    }
    try {
      await API.registerTaskAsync(name, { minimumInterval: 7200 });
      const registered = await TaskManager.isTaskRegisteredAsync(name);
      assertResult(registered === true, '测试任务未能成功注册。');

      await API.unregisterTaskAsync(name);
      const afterUnregister = await TaskManager.isTaskRegisteredAsync(name);
      assertResult(afterUnregister === false, '注销后仍显示已注册。');

      const optionsAfter = await TaskManager.getTaskOptionsAsync<Record<string, unknown> | null>(name);
      assertResult(optionsAfter === null, '注销后仍残留任务参数。');

      // 重复注销已移除任务：HarmonyOS/Android 幂等 resolve，上游 iOS EXTaskManager 抛 Task not found
      let repeatNote = '重复注销幂等无异常';
      try {
        await API.unregisterTaskAsync(name);
      } catch (repeatErr) {
        const repeatMsg = repeatErr instanceof Error ? repeatErr.message : String(repeatErr);
        if (!/not found/i.test(repeatMsg)) throw repeatErr;
        repeatNote = `重复注销按平台返回未找到（${repeatMsg.slice(0, 60)}）`;
      }
      assertResult(!(await TaskManager.isTaskRegisteredAsync(name)), '重复注销后任务仍显示已注册。');

      return [
        `1. registerTaskAsync("${name}", { minimumInterval: 7200 }) => isTaskRegisteredAsync=${registered}`,
        `2. unregisterTaskAsync("${name}") => isTaskRegisteredAsync=${afterUnregister}`,
        `3. getTaskOptionsAsync => null，${repeatNote}`,
      ].join('\n');
    } catch (error) {
      if (
        error instanceof Error &&
        error.message.includes('Background Fetch has not been configured')
      ) {
        throw new CaseConditionError('当前 iOS 宿主未启用 Background Fetch 能力配置。');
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
        <Text>{'已安装启用 expo-background-fetch 原生模块的示例应用，且专用测试任务未被占用。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击下方「注销指定测试任务」按钮。'}</Text>
        <Text>{'2. 查看「执行结果」中的状态流转（true → false）日志，确认 Result 自动判定为 PASS。'}</Text>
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
