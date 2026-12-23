import { Text } from 'react-native';
import { withSample } from '../mediaFixtures';
import { assertResult } from '../../validation/publicTypes';
import { Platform } from 'react-native';
import { CaseConditionError } from '../../registry';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "普通 PNG 返回空子类型数组。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'ios') {
      throw new CaseConditionError('该 API（Asset.getMediaSubtypes）为 iOS 平台特有，Android 和 HarmonyOS 不适用。');
    }
    return withSample(async (asset) => {
      const value = await asset.getMediaSubtypes();
      assertResult(Array.isArray(value) && value.length === 0, '实际：' + JSON.stringify(value));
      return JSON.stringify(value);
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"仅 iOS。允许照片库访问，使用内置静态 PNG。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取静态图子类型」，代码执行 Asset.getMediaSubtypes。"}</Text>
        <Text>{"2. 在「执行结果」核对实际返回和判定。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取静态图子类型"}>
        <ActionButton
          label={"读取静态图子类型"}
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
