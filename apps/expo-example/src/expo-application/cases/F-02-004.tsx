import { Platform, Text } from 'react-native';
import * as API from 'expo-application';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "返回 ApplicationReleaseType 枚举内的值。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'ios') throw new CaseConditionError('仅 iOS 提供发布类型。');
    const value = await API.getIosApplicationReleaseTypeAsync();
    const name = API.ApplicationReleaseType[value];
    assertResult(typeof name === 'string', '返回值不属于 ApplicationReleaseType。');
    return name + '（' + value + '）';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"仅 iOS。记录测试包来自模拟器、本地开发或分发渠道。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取 iOS 发布类型」。"}</Text>
        <Text>{"2. 查看「执行结果」中的枚举名称和数值，并与构建渠道对照。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取 iOS 发布类型"}>
        <ActionButton
          label={"读取 iOS 发布类型"}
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
