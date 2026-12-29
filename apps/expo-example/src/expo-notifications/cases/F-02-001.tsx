import * as API from 'expo-notifications';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '只读查询返回非负整数角标数。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const count = await API.getBadgeCountAsync();
    assertResult(Number.isInteger(count) && count >= 0, '角标数不是非负整数：' + String(count));
    return `当前角标数：${count}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'可在 iOS / Android / HarmonyOS 三端运行；本用例仅读取当前角标数，不会修改桌面角标。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「读取应用角标数」。'}</Text>
        <Text>{'2. 在「执行结果」核对返回数值。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="读取应用角标数">
        <ActionButton
          label="读取应用角标数"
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
