import { Platform, Text } from 'react-native';
import * as API from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';

import { registrationProbes } from '../../backgroundTestTasks';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '负数与 0 秒间隔均被拒绝；设置有效间隔后可被新注册及已注册的后台拉取任务生效，结束后自动恢复默认值并清理任务。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const os = String(Platform.OS);
    if (os === 'android' || os === 'web') {
      await API.setMinimumIntervalAsync(7200);
      throw new CaseConditionError(
        'setMinimumIntervalAsync 在 Android / Web 平台为上游定义的空操作（仅 iOS 与 HarmonyOS 生效）。'
      );
    }
    if (os === 'ios') {
      await API.setMinimumIntervalAsync(7200);
      await API.setMinimumIntervalAsync(1200);
      return [
        '1. setMinimumIntervalAsync(7200) => 调用成功',
        '2. setMinimumIntervalAsync(1200) => 恢复成功',
      ].join('\n');
    }
    if (os === 'harmony') {
      const name = registrationProbes.fetch;
      if (await TaskManager.isTaskRegisteredAsync(name)) {
        throw new CaseConditionError('专用测试任务当前正在使用中，请先注销后再执行。');
      }

      let rejectedNegative = false;
      try {
        await API.setMinimumIntervalAsync(-1);
      } catch {
        rejectedNegative = true;
      }
      assertResult(rejectedNegative, '负数间隔 (-1) 未被拒绝。');

      let rejectedZero = false;
      try {
        await API.setMinimumIntervalAsync(0);
      } catch {
        rejectedZero = true;
      }
      assertResult(rejectedZero, '零间隔 (0) 未被拒绝。');

      try {
        await API.setMinimumIntervalAsync(7200);
        await API.registerTaskAsync(name, {});
        const inherited = await TaskManager.getTaskOptionsAsync<{ minimumInterval?: number }>(name);
        assertResult(
          inherited?.minimumInterval === 7200,
          `新注册任务未继承 7200 秒默认间隔，实际为 ${String(inherited?.minimumInterval)}。`
        );

        await API.setMinimumIntervalAsync(9000);
        const updated = await TaskManager.getTaskOptionsAsync<{ minimumInterval?: number }>(name);
        assertResult(
          updated?.minimumInterval === 9000,
          `更新间隔后已注册任务未同步为 9000 秒，实际为 ${String(updated?.minimumInterval)}。`
        );

        return [
          '1. setMinimumIntervalAsync(-1) => 已拒绝',
          '2. setMinimumIntervalAsync(0) => 已拒绝',
          `3. setMinimumIntervalAsync(7200) 后注册默认任务 => minimumInterval=${inherited.minimumInterval} 秒`,
          `4. setMinimumIntervalAsync(9000) 更新已注册任务 => minimumInterval=${updated.minimumInterval} 秒`,
          '5. 已在 finally 中注销测试任务并恢复默认间隔 1200 秒',
        ].join('\n');
      } finally {
        if (await TaskManager.isTaskRegisteredAsync(name)) {
          await API.unregisterTaskAsync(name);
        }
        await API.setMinimumIntervalAsync(1200);
      }
    }
    throw new CaseConditionError(`当前平台 (${os}) 不支持此用例。`);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'在 iOS 或 HarmonyOS 真机运行示例应用（Android / Web 上该接口为上游空操作，返回条件不满足），且专用后台拉取测试任务未被占用。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击下方「设置后台拉取最短间隔」按钮。'}</Text>
        <Text>{'2. 查看「执行结果」中非法间隔拒绝、默认间隔继承、已注册任务更新及自动恢复日志，确认 Result 自动判定为 PASS。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="设置后台拉取最短间隔">
        <ActionButton
          label="设置后台拉取最短间隔"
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
