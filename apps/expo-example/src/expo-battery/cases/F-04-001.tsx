import { Platform, Text } from 'react-native';
import * as API from 'expo-battery';
import * as Device from 'expo-device';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '返回布尔值；真机原生端应返回 true，iOS 模拟器按上游设计返回 false，Web 依浏览器支持情况返回。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const value = await API.isAvailableAsync();
    assertResult(typeof value === 'boolean', '可用性不是布尔值。');
    if (Platform.OS === 'ios' && !Device.isDevice) {
      assertResult(value === false, `iOS 模拟器按上游 BatteryModule.swift 应返回 false，实际为 ${String(value)}。`);
      return '平台：ios 模拟器；电池服务可用性：不可用 (false，符合上游模拟器设计)';
    }
    if (Platform.OS !== 'web') assertResult(value, `当前原生平台（${Platform.OS}）电池服务不可用。`);
    return `平台：${Platform.OS}；电池服务可用性：${value ? '可用 (true)' : '不可用 (false)'}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用安装了电池模块的 Demo，保持当前设备状态。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「检查电池服务」。'}</Text>
        <Text>{'2. 在「执行结果」查看可用性结果。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="检查电池服务">
        <ActionButton
          label="检查电池服务"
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
