import { Text } from 'react-native';
import { withSample } from '../mediaFixtures';
import { assertResult } from '../../validation/publicTypes';
import { Platform } from 'react-native';
import { CaseConditionError } from '../../registry';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = 'iOS 端无方向数据时返回 null，否则为 1 到 8 的整数；Android / HarmonyOS 提示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'ios') {
      throw new CaseConditionError('该 API（Asset.getOrientation）为 iOS 平台特有，Android 和 HarmonyOS 不适用。');
    }
    return withSample(async (asset) => {
      const value = await asset.getOrientation();
      assertResult(value === null || (Number.isInteger(value) && value >= 1 && value <= 8), '实际：' + JSON.stringify(value));
      return JSON.stringify(value);
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'仅 iOS（@platform ios）。允许照片库访问，使用内置静态 PNG；Android / HarmonyOS 将直接提示「条件不满足」。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「读取样例方向」，在 iOS 上执行 Asset.getOrientation。'}</Text>
        <Text>{'2. 在 iOS 上核对返回 null 或 1–8 整数；在 Android / HarmonyOS 上确认 Result 显示「条件不满足」。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取样例方向"}>
        <ActionButton
          label={"读取样例方向"}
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
