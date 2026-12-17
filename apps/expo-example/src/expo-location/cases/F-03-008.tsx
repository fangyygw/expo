import { Platform, Text } from 'react-native';
import * as API from 'expo-location';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { permissionSummary } from '../locationChecks';

const expected = "授权状态字段有效且相互一致。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [, , refresh] = API.useMotionActivityPermissions({ get: false });
  async function verify() {
    if (Platform.OS === 'web') throw new CaseConditionError('Web 没有运动识别权限。');
    return permissionSummary(await refresh());
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"运动识别只在支持该硬件的移动设备上测试。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「刷新运动识别 Hook」。程序读取当前授权。"}</Text>
        <Text>{"2. 在「执行结果」核对 status、granted 和 canAskAgain。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"刷新运动识别 Hook"}>
        <ActionButton
          label={"刷新运动识别 Hook"}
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
