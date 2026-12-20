import * as API from 'expo-calendar';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { permissionSummary } from '../calendarFixtures';

const expected = '系统权限申请返回合法权限对象，status、granted 和 canAskAgain 符合权限约定。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return permissionSummary(await API.requestCalendarPermissions(false));
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>使用带日历模块的示例宿主。本用例仅触发权限申请，不写入任何日历数据。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {
            '1. 点击「申请日历访问」，如系统弹出权限请求框请做出选择（建议点允许，方便后续用例测试）。\n2. 在「执行结果」核对 status、granted 和 canAskAgain 字段。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="申请日历访问">
        <ActionButton
          label="申请日历访问"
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
