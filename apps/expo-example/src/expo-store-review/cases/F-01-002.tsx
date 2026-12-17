import { Text } from 'react-native';
import * as StoreReview from 'expo-store-review';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = '有商店地址或系统评价能力时，hasAction 必须为 true，否则为 false。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    const url = StoreReview.storeUrl();
    const available = await StoreReview.isAvailableAsync();
    const hasAction = await StoreReview.hasAction();
    assertResult(hasAction === (Boolean(url) || available), `评价入口状态不一致：${hasAction}`);
    return `hasAction = ${hasAction}，系统能力 = ${available}，商店地址 = ${url ?? 'null'}`;
  }
  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'在装有 Expo Demo 的设备上测试。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「检查评价入口」。'}</Text>
        <Text>{'2. 核对结果里的 hasAction、系统能力和商店地址。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'检查评价入口'}>
        <ActionButton
          label={'检查评价入口'}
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
