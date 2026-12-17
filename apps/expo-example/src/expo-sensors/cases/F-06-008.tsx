import { Text } from 'react-native';
import * as API from 'expo-sensors';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireSensor, timedCapture, verifySample } from '../sensorChecks';

const expected = "两种间隔均收到 3 个照度样本，样本照度和时间戳符合约定。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const sensor = API.LightSensor;

    await requireSensor(sensor);
    assertResult(sensor.getListenerCount() === 0, '请先关闭其他该传感器的监听。');
    try {
      sensor.setUpdateInterval(100);
      const fast = await timedCapture((receive) => sensor.addListener(receive));
      sensor.setUpdateInterval(400);
      const slow = await timedCapture((receive) => sensor.addListener(receive));
      for (const { value } of [...fast, ...slow]) verifySample('LightSensor', value);
        return '100 ms：' + fast.map((item) => item.at).join(', ') + '; 400 ms：' + slow.map((item) => item.at).join(', ');
    } finally {
      sensor.setUpdateInterval(100);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用安装了传感器模块的测试包。 遮住再移开光线传感区域。 文档标注 Android，仓库鸿蒙提供对应实现。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「环境光设置采样间隔」。程序先以 100 ms、再以 400 ms 各采 3 个样本。"}</Text>
        <Text>{"2. 在两轮采样期间保持前台。遮住再移开光线传感区域。"}</Text>
        <Text>{"3. 在「执行结果」比较两轮回调相对时刻。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"环境光设置采样间隔"}>
        <ActionButton
          label={"环境光设置采样间隔"}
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
