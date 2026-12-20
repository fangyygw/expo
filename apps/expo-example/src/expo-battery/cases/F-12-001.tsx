import { Platform, Text } from 'react-native';
import * as API from 'expo-battery';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '返回布尔值；鸿蒙宿主声明支持电池服务。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const value = await API.isAvailableAsync();
    assertResult(typeof value === 'boolean', '可用性不是布尔值。');
    if (String(Platform.OS) === 'harmony') assertResult(value, '鸿蒙电池服务不可用。');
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
