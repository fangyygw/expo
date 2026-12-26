import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withContact, requireMember, fieldMatches, setterSucceeded } from '../contactFixtures';

const expected = '该 API 为 iOS 平台特有（@platform ios）；HarmonyOS 上显示「条件不满足」。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'ios') {
      throw new CaseConditionError(`旧姓（maidenName）为 iOS 平台特有接口，当前平台（${Platform.OS}）不适用。`);
    }
    return withContact(async (contact) => {
      requireMember(contact, 'setMaidenName');
      requireMember(contact, 'getMaidenName');
      const sample = '示例旧姓';
      const changed = await contact.setMaidenName(sample);
      const actual = await contact.getMaidenName();
      assertResult(setterSucceeded(changed) && fieldMatches(actual, sample), '样例字段读回不一致。');
      return JSON.stringify(actual);
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'本接口为 iOS 平台特有（@platform ios），HarmonyOS 无需授权，直接判定为「条件不满足」。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「Contact.getMaidenName」。\n2. 在「执行结果」核对 HarmonyOS 是否显示「条件不满足」及清晰说明。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'Contact.getMaidenName'}>
        <ActionButton
          label={'Contact.getMaidenName'}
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
