import { Text } from 'react-native';
import * as API from 'expo-background-task';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { checkRegistration } from '../../backgroundTestTasks';

const expected =
  '未定义任务与负数间隔均被拒绝；重复注册仅生成一条任务记录；测试宿主投递模拟事件并收到 JS 回执后自动注销清理。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if ((await API.getStatusAsync()) !== API.BackgroundTaskStatus.Available) {
      throw new CaseConditionError('当前环境后台任务受限（如 iOS 模拟器不支持 BGTaskScheduler）。');
    }
    const isNotConfigured = (error: unknown) =>
      error instanceof Error && error.message.includes('Background Task has not been configured');
    let rejectedUndefined = false;
    try {
      await API.registerTaskAsync('expo-example.worker.not-defined', { minimumInterval: 120 });
    } catch (error) {
      if (isNotConfigured(error)) {
        throw new CaseConditionError('当前 iOS 宿主未启用 Background Task 能力配置。');
      }
      rejectedUndefined = true;
    }
    assertResult(rejectedUndefined, '注册未通过 TaskManager.defineTask 定义的任务时应抛出异常。');

    let summary: string;
    try {
      summary = await checkRegistration('worker');
    } catch (error) {
      if (isNotConfigured(error)) {
        throw new CaseConditionError('当前 iOS 宿主未启用 Background Task 能力配置。');
      }
      throw error;
    }
    return [
      '1. 未定义任务 registerTaskAsync 被正确拒绝',
      `2. 完整注册/重复注册/模拟投递/回执/注销校验：${summary}`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'在已启用 expo-background-task 原生模块的设备上运行示例应用。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击下方「注册并验证测试任务」按钮。'}</Text>
        <Text>{'2. 等待自动完成未定义拒绝、负数间隔拒绝、重复注册、模拟投递回执与自动注销。'}</Text>
        <Text>{'3. 查看「执行结果」中的步骤日志，确认 Result 自动判定为 PASS。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="注册并验证测试任务">
        <ActionButton
          label="注册并验证测试任务"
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
