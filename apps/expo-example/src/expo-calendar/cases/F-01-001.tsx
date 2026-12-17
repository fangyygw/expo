import { getCalendarPermissions } from 'expo-calendar';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "status 为 granted、denied 或 undetermined。只有 granted 状态对应 granted=true；canAskAgain 为布尔值。";

export default function TestCase() {
  const { run, state } = useCaseResult();

  async function test() {
    const result = await getCalendarPermissions(false);
    if (
      !['granted', 'denied', 'undetermined'].includes(result.status) ||
      result.granted !== (result.status === 'granted') ||
      typeof result.canAskAgain !== 'boolean'
    ) {
      throw new Error('权限响应与约定不符：' + JSON.stringify(result));
    }
    return 'status = ' + result.status + '，granted = ' + result.granted + '，canAskAgain = ' + result.canAskAgain;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用带日历模块的示例宿主。可在系统设置调整应用授权后复测。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取权限状态」。页面只读取当前授权。\n2. 在「执行结果」核对 status、granted 和 canAskAgain。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="读取权限状态">
        <ActionButton
          label="读取权限状态"
          disabled={state.phase === 'running'}
          onPress={() => void run(test)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}
