import { Text } from 'react-native';
import * as API from 'expo-battery';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '返回当前省电模式的布尔状态。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const value = await API.isLowPowerModeEnabledAsync();
    assertResult(typeof value === 'boolean', '省电状态类型错误。');
    return `省电模式：${value ? '已开启 (true)' : '未开启 (false)'}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用安装了电池模块的 Demo，保持当前设备状态。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「读取省电模式」。'}</Text>
        <Text>{'2. 在「执行结果」查看布尔值；可在系统快捷开关切换省电模式后再次读取对照。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="读取省电模式">
        <ActionButton
          label="读取省电模式"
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
