import { getCalendarPermissions } from 'expo-calendar';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { permissionSummary } from '../calendarFixtures';

const expected =
  'status 为 granted、denied 或 undetermined；仅当 status=granted 时 granted=true；canAskAgain 为布尔值。';

export default function TestCase() {
  const { run, state } = useCaseResult();

  async function test() {
    const result = await getCalendarPermissions(false);
    return permissionSummary(result);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>使用带日历模块的示例宿主。本用例只读取当前授权状态，不弹窗、不写入数据。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {
            '1. 点击「读取权限状态」。\n2. 在「执行结果」核对 status、granted 和 canAskAgain 是否符合约定。'
          }
        </Text>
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
