import { Text } from 'react-native';
import * as API from 'expo-battery';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { checkLevel, formatBatteryLevel } from '../batteryChecks';

const expected = '返回 0 到 1 的小数；未知电量为 -1。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const value = await API.getBatteryLevelAsync();
    checkLevel(value);
    return `当前电量：${formatBatteryLevel(value)}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用安装了电池模块的 Demo，保持当前设备状态。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「读取电量比例」。'}</Text>
        <Text>{'2. 在「执行结果」查看电量百分比与 0–1 小数，并与系统状态栏电量对照。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="读取电量比例">
        <ActionButton
          label="读取电量比例"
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
