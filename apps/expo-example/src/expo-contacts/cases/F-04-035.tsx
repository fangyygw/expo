import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withContact, requireMember, fieldMatches } from '../contactFixtures';

const expected = '该 API 为 iOS 平台特有（@platform ios）；HarmonyOS 上显示「条件不满足」。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'ios') {
      throw new CaseConditionError(`社交资料（SocialProfiles）为 iOS 平台特有接口，当前平台（${Platform.OS}）不适用。`);
    }
    return withContact(async (contact) => {
      requireMember(contact, 'updateSocialProfile');
      requireMember(contact, 'addSocialProfile');
      const sample = { username: 'expo-demo', url: 'https://example.invalid/profile' };
      const id = await contact.addSocialProfile(sample);
      const item = (await contact.getSocialProfiles()).find((entry) => entry.id === id);
      assertResult(item && fieldMatches(item.username, sample.username), '新增测试字段未匹配。');
      const updated = { ...item, username: 'expo-changed' };
      await contact.updateSocialProfile(updated);
      assertResult(
        (await contact.getSocialProfiles()).some((row) => fieldMatches(row.username, updated.username)),
        '更新值没有读回。'
      );
      return '已读回更新值。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'本接口为 iOS 平台特有（@platform ios），HarmonyOS 无需授权，直接判定为「条件不满足」。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「Contact.updateSocialProfile」。\n2. 在「执行结果」核对 HarmonyOS 是否显示「条件不满足」及清晰说明。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'Contact.updateSocialProfile'}>
        <ActionButton
          label={'Contact.updateSocialProfile'}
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
