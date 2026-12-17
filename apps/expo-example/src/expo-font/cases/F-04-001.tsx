import { Platform, Text } from 'react-native';
import * as API from 'expo-font';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { fontSource } from '../fixtures';

const expected = '字体在注册前、加载后、注销后分别返回 false、true、false。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (String(Platform.OS) !== 'harmony') {
      throw new CaseConditionError('此用例用于验证 HarmonyOS 字体实现。');
    }

    const family = 'ExpoExampleIsLoaded' + Date.now();
    const initial = API.isLoaded(family);
    await API.loadAsync(family, fontSource);
    let loaded: boolean;
    try {
      loaded = API.isLoaded(family);
    } finally {
      await API.unloadAsync(family);
    }
    const removed = API.isLoaded(family);
    assertResult(!initial && loaded && !removed, '字体注册状态不符合预期。');
    return [initial, loaded, removed].join(' → ');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>已安装带有内置字体资源的 HarmonyOS 示例应用。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>1. 点击「isLoaded」，页面自动加载内置字体到临时系列，再注销并读取三个阶段的 isLoaded 状态。</Text>
        <Text>2. 在 Result 中核对：字体在注册前、加载后、注销后分别返回 false、true、false。</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="isLoaded">
        <ActionButton
          label="isLoaded"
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
