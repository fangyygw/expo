import { Text } from 'react-native';
import * as API from 'expo-sensors';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { permissionSummary } from '../sensorChecks';

const expected = "权限状态与 granted 一致；canAskAgain 为布尔值。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const sensor = API.LightSensor;
    return permissionSummary(await sensor.getPermissionsAsync());
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用安装了传感器模块的测试包。Android / HarmonyOS 支持环境光传感；iOS 无环境光 API 时返回条件不满足。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「环境光读取权限」。代码只读取当前授权字段。"}</Text>
        <Text>{"2. 在「执行结果」核对 status、granted 和 canAskAgain。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"环境光读取权限"}>
        <ActionButton
          label={"环境光读取权限"}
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
