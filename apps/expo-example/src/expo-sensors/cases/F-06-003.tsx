import { Text } from 'react-native';
import * as API from 'expo-sensors';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { requireSensor, capture, useAbortSignal, verifySample } from '../sensorChecks';

const expected = "在等待窗口内收到读数。illuminance 为非负值，timestamp 有限。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const { createSignal } = useAbortSignal();

  async function verify() {
    const sensor = API.LightSensor;
    const signal = createSignal();

    await requireSensor(sensor);
    const [sample] = await capture((receive) => sensor.addListener(receive), 1, 5000, signal);
    return verifySample('LightSensor', sample);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用安装了传感器模块的测试包。遮住再移开光线传感区域。Android / HarmonyOS 支持；iOS 显示条件不满足。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「环境光采样」。遮住再移开光线传感区域。"}</Text>
        <Text>{"2. 查看「执行结果」中的首个有效回调。收到样本后程序自动退订。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"环境光采样"}>
        <ActionButton
          label={"环境光采样"}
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
