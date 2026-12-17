import { Text } from 'react-native';
import * as StoreReview from 'expo-store-review';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = '返回布尔值。true 表示设备具备系统评价能力，false 表示当前不可用。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    const available = await StoreReview.isAvailableAsync();
    assertResult(typeof available === 'boolean', '评价能力应为布尔值');
    return `isAvailableAsync = ${available}`;
  }
  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'在装有 Expo Demo 的设备上测试。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「检查评价能力」。'}</Text>
        <Text>{'2. 查看执行结果里的 isAvailableAsync。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'检查评价能力'}>
        <ActionButton
          label={'检查评价能力'}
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
