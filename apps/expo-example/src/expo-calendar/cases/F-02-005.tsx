import { Platform, Text } from 'react-native';
import * as API from 'expo-calendar';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { permissionSummary } from '../calendarFixtures';

const expected = "status、granted 和 canAskAgain 符合权限约定。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [, , refresh] = API.useRemindersPermissions({ get: false });
  async function verify() {
    if (Platform.OS !== 'ios') throw new CaseConditionError('提醒权限仅 iOS 提供。');
    return permissionSummary(await refresh());
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"授权日历访问。此用例仅写入本次创建的临时数据。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「刷新提醒权限 Hook」，如系统询问权限则作出选择。"}</Text>
        <Text>{"2. 查看「执行结果」中的权限字段。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"刷新提醒权限 Hook"}>
        <ActionButton
          label={"刷新提醒权限 Hook"}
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
