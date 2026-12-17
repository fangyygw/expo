import { Platform, Text } from 'react-native';
import * as API from 'expo-font';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { fontSource } from '../fixtures';

const expected = '加载前、发起加载后和加载完成后分别返回 false、true、false。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (String(Platform.OS) !== 'harmony') {
      throw new CaseConditionError('此用例用于验证 HarmonyOS 字体实现。');
    }

    const family = 'ExpoExampleIsLoading' + Date.now();
    const initial = API.isLoading(family);
    const pending = API.loadAsync(family, fontSource);
    const loading = API.isLoading(family);
    await pending;
    try {
      const finished = API.isLoading(family);
      assertResult(!initial && loading && !finished, '字体加载状态不符合预期。');
      return [initial, loading, finished].join(' → ');
    } finally {
      await API.unloadAsync(family);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>已安装带有内置字体资源的 HarmonyOS 示例应用。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>1. 点击「isLoading」，页面自动发起内置字体加载，记录发起前、尚在加载及完成后的状态。</Text>
        <Text>2. 在 Result 中核对：加载前、发起加载后和加载完成后分别返回 false、true、false。</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="isLoading">
        <ActionButton
          label="isLoading"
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
