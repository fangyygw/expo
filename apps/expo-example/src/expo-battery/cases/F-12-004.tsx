import { Platform, Text } from 'react-native';
import * as API from 'expo-battery';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = 'Android 返回对当前应用的电池优化布尔值；iOS / HarmonyOS / Web 校验安全返回 false 并标记为条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android') {
      const value = await API.isBatteryOptimizationEnabledAsync();
      assertResult(value === false, `非 Android 平台预期返回 false，实际返回 ${String(value)}。`);
      throw new CaseConditionError(
        `该 API（isBatteryOptimizationEnabledAsync）为 Android 平台特有（Doze 电池优化），当前平台（${Platform.OS}）不适用（已验证调用安全返回 false）。跨平台查询省电状态可使用 isLowPowerModeEnabledAsync。`
      );
    }
    const value = await API.isBatteryOptimizationEnabledAsync();
    assertResult(typeof value === 'boolean', '电池优化结果不是布尔值。');
    return `电池优化状态：${value ? '已开启 (true)' : '未开启 (false)'}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'仅适用于 Android 6.0 或更高版本设备；iOS / HarmonyOS / Web 无 Android Doze 电池优化语义。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「查询电池优化」。'}</Text>
        <Text>{'2. 在「执行结果」查看结论：Android 返回布尔值；非 Android 平台应显示「条件不满足」及平台说明。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="查询电池优化">
        <ActionButton
          label="查询电池优化"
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
