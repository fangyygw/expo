import { Text } from 'react-native';
import * as API from 'expo-sensors';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { requireSensor, capture, useAbortSignal, verifySample } from '../sensorChecks';

const expected = "在等待窗口内收到读数。有限的 x、y、z 和 timestamp。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const { createSignal } = useAbortSignal();

  async function verify() {
    const sensor = API.MagnetometerUncalibrated;
    const signal = createSignal();

    await requireSensor(sensor);
    const [sample] = await capture((receive) => sensor.addListener(receive), 1, 5000, signal);
    return verifySample('MagnetometerUncalibrated', sample);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用安装了传感器模块的测试包。 轻转设备，远离强磁源。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「未校准磁力计采样」。轻转设备，远离强磁源。"}</Text>
        <Text>{"2. 查看「执行结果」中的首个有效回调。收到样本后程序自动退订。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"未校准磁力计采样"}>
        <ActionButton
          label={"未校准磁力计采样"}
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
