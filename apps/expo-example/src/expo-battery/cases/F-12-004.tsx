import { Platform, Text } from 'react-native';
import * as API from 'expo-battery';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "Android 返回对当前应用的电池优化布尔值。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== "android") throw new CaseConditionError("此项电池优化只在 Android 有对应原生语义。");
    const value = await API.isBatteryOptimizationEnabledAsync();
    assertResult(typeof value === "boolean", "电池优化结果不是布尔值。");
    return JSON.stringify(value);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用 Android 6.0 或更高版本的测试设备。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「查询电池优化」。"}</Text>
        <Text>{"2. 在「执行结果」查看接口返回。切换电池状态后可再次读取并对照。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"查询电池优化"}>
        <ActionButton
          label={"查询电池优化"}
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
