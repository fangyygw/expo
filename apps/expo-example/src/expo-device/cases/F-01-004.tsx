import { Platform, Text } from 'react-native';
import * as Device from 'expo-device';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "返回布尔值；Web 返回 false。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (String(Platform.OS) === 'harmony') {
      throw new CaseConditionError('当前鸿蒙宿主没有 Root 检测实现。');
    }
    const value = await Device.isRootedExperimentalAsync();
    assertResult(typeof value === 'boolean' && (Platform.OS !== 'web' || value === false), '返回值不符合平台约定。');
    return '实验性检测结果：' + value;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用 Android、iOS 或 Web。当前鸿蒙宿主没有原生实现。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「查询实验性 Root 状态」。"}</Text>
        <Text>{"2. 在「执行结果」核对返回类型，Web 应始终为 false。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"查询实验性 Root 状态"}>
        <ActionButton
          label={"查询实验性 Root 状态"}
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
