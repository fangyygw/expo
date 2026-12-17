import { Text } from 'react-native';
import * as API from 'expo-notifications';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { intervalTrigger } from '../notificationFixtures';

const expected = "单次 60 秒通知的计算时间比当前时间晚约 60 秒。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const before = Date.now();
    const at = await API.getNextTriggerDateAsync(intervalTrigger(60));
    const after = Date.now();
    assertResult(at !== null && at >= before + 59000 && at <= after + 61000, '计算出的触发时间超出 60 秒窗口。');
    return new Date(at).toISOString();
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用独立 Demo 设备，允许通知权限。涉及清理只操作本页样例通知。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「核对下一次触发时间」，程序用本次创建的样例执行 getNextTriggerDateAsync。"}</Text>
        <Text>{"2. 在「执行结果」核对状态。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"核对下一次触发时间"}>
        <ActionButton
          label={"核对下一次触发时间"}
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
