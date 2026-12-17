import { Platform, Text } from 'react-native';
import * as API from 'expo-network';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "返回布尔值，与系统面板中的当前开关相符。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (String(Platform.OS) !== 'harmony' && Platform.OS !== 'android') {
      throw new CaseConditionError('当前平台不提供飞行模式开关的查询接口。');
    }
    const value = await API.isAirplaneModeEnabledAsync();
    assertResult(typeof value === 'boolean', '飞行模式返回值类型无效。');
    return '飞行模式：' + value;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用鸿蒙或 Android。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取飞行模式」，查看当前布尔状态。"}</Text>
        <Text>{"2. 在系统面板切换飞行模式，再回到页面读取。完成后恢复原设置。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取飞行模式"}>
        <ActionButton
          label={"读取飞行模式"}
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
