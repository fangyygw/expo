import { Text } from 'react-native';
import * as API from 'expo-notifications';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "角标返回非负整数，写入支持时读回相同数字。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const previous = await API.getBadgeCountAsync();
    const wanted = previous === 2 ? 3 : 2;
    try {
      if (!(await API.setBadgeCountAsync(wanted))) throw new CaseConditionError('系统或权限不支持设置角标。');
      assertResult((await API.getBadgeCountAsync()) === wanted, '角标回读不一致。');
      return '设置后读回：' + wanted + '，测试结束恢复原值。';
    } finally {
      await API.setBadgeCountAsync(previous);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用独立 Demo 设备，允许通知权限。涉及清理只操作本页样例通知。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「设置并恢复角标数」，程序用本次创建的样例执行 setBadgeCountAsync。"}</Text>
        <Text>{"2. 在「执行结果」核对状态。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"设置并恢复角标数"}>
        <ActionButton
          label={"设置并恢复角标数"}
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
