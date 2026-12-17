import { Text } from 'react-native';
import * as API from 'expo-contacts';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withContact, requireMember, fieldMatches } from '../contactFixtures';

const expected = "集合字段回读符合本次追加、更新或删除的预期。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withContact(async (contact, name, markDeleted) => {
      requireMember(contact, 'updateSocialProfile');
      requireMember(contact, 'addSocialProfile');
      const sample = { username: 'expo-demo', url: 'https://example.invalid/profile' };
      const id = await contact.addSocialProfile(sample);
      const item = (await contact.getSocialProfiles()).find((entry) => entry.id === id);
      assertResult(item && fieldMatches(item.username, sample.username), '新增测试字段未匹配。');
      const updated = { ...item, username: 'expo-changed' };
      await contact.updateSocialProfile(updated);
      assertResult((await contact.getSocialProfiles()).some((row) => fieldMatches(row.username, updated.username)), '更新值没有读回。');
      return '已读回更新值。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"授权通讯录。涉及写入时只使用程序本次创建的样例记录。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「Contact.updateSocialProfile」，使用固定样本 { username: 'expo-demo', url: 'https://example.invalid/profile' }。"}</Text>
        <Text>{"2. 核对「执行结果」中的字段匹配，程序将清理临时联系人。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"Contact.updateSocialProfile"}>
        <ActionButton
          label={"Contact.updateSocialProfile"}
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
