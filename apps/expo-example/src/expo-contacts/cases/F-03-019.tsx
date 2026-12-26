import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withContact, requireMember, fieldMatches, setterSucceeded, requireHarmonyUnsupported } from '../contactFixtures';

const expected = 'iOS/Android 返回写入的公司拼音；HarmonyOS 上 Contacts Kit 不支持 phoneticCompanyName 字段，返回「条件不满足」。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    requireHarmonyUnsupported(
      'HarmonyOS Contacts Kit 的 Organization 模型仅支持单位名称（company）和职位（jobTitle），系统不支持公司拼音（phoneticCompanyName）字段。'
    );
    return withContact(async (contact) => {
      requireMember(contact, 'setPhoneticCompanyName');
      requireMember(contact, 'getPhoneticCompanyName');
      const sample = 'ExpoYin';
      const changed = await contact.setPhoneticCompanyName(sample);
      const actual = await contact.getPhoneticCompanyName();
      assertResult(setterSucceeded(changed) && fieldMatches(actual, sample), '样例字段读回不一致。');
      return JSON.stringify(actual);
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'HarmonyOS Contacts Kit 的 Organization 不含公司拼音字段，本用例在 HarmonyOS 上应报告「条件不满足」。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「Contact.getPhoneticCompanyName」。\n2. 在「执行结果」确认 HarmonyOS 显示「条件不满足」及系统限制说明。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'Contact.getPhoneticCompanyName'}>
        <ActionButton
          label={'Contact.getPhoneticCompanyName'}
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
