import * as API from 'expo-calendar';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel } from '../../ui';
import { permissionSummary } from '../calendarFixtures';

const expected = 'useCalendarPermissions Hook 刷新后返回合法权限对象，且 Hook 状态与实测字段一致。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [status, , refresh] = API.useCalendarPermissions({ get: false });

  async function verify() {
    return permissionSummary(await refresh());
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>使用带日历模块的示例宿主。本用例仅刷新 Hook 权限状态，不写入任何数据。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {
            '1. 点击「刷新日历权限 Hook」。\n2. 观察上方 Hook 状态栏更新，并在「执行结果」核对 status、granted 和 canAskAgain。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="刷新日历权限 Hook">
        <DataRow
          label="Hook 当前状态"
          value={status ? `${status.status} (granted=${status.granted})` : '尚未刷新'}
        />
        <ActionButton
          label="刷新日历权限 Hook"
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
