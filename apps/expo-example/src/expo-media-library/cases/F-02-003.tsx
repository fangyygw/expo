import { Platform, Text } from 'react-native';
import { isAvailableAsync } from 'expo-media-library/legacy';
import { assertResult } from '../../validation/publicTypes';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = '返回布尔值。在移动端（iOS / Android / HarmonyOS）应返回 true，Web 端返回 false。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const available = await isAvailableAsync();
    assertResult(typeof available === 'boolean', '没有返回布尔值');
    const want = Platform.OS !== 'web';
    assertResult(available === want, `isAvailableAsync 期望 ${String(want)}，实际 ${String(available)}`);
    return 'isAvailableAsync：' + available;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用任意安装了该 Demo 的平台。该接口位于 expo-media-library/legacy 兼容入口。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「检查媒体库可用性」，代码调用 expo-media-library/legacy 的 isAvailableAsync。'}</Text>
        <Text>{'2. 在「执行结果」核对实际返回布尔值和判定。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'检查媒体库可用性'}>
        <ActionButton
          label={'检查媒体库可用性'}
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
