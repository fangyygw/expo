import { Platform, Text } from 'react-native';
import * as Device from 'expo-device';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '两次时长均为非负的毫秒数，保持前台间隔 300 ms 后第二次读数应严格大于第一次。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS === 'web') throw new CaseConditionError('Web 没有设备启动时长。');
    const first = await Device.getUptimeAsync();
    await new Promise((resolve) => setTimeout(resolve, 300));
    const second = await Device.getUptimeAsync();
    const delta = second - first;
    assertResult(
      Number.isFinite(first) && Number.isFinite(second) && first >= 0 && second > first,
      `启动时长无效或没有增长：首次=${first}，再次=${second}`
    );
    return [
      `首次读数：${first} ms（约 ${(first / 1000).toFixed(1)} s）`,
      `间隔 300 ms 后再次读数：${second} ms`,
      `增长差值：+${delta} ms`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用鸿蒙、Android 或 iOS。执行期间保持应用在前台。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「检查启动时长」，程序自动间隔 300 ms 读取两次。'}</Text>
        <Text>{'2. 在「执行结果」核对两次毫秒数及正向增长差值。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'检查启动时长'}>
        <ActionButton
          label={'检查启动时长'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}
