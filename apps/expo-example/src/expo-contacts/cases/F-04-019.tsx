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
      requireMember(contact, 'updateUrlAddress');
      requireMember(contact, 'addUrlAddress');
      const sample = { url: 'https://example.invalid/sample' };
      const id = await contact.addUrlAddress(sample);
      const item = (await contact.getUrlAddresses()).find((entry) => entry.id === id);
      assertResult(item && fieldMatches(item.url, sample.url), '新增测试字段未匹配。');
      const updated = { ...item, url: 'https://example.invalid/changed' };
      await contact.updateUrlAddress(updated);
      assertResult((await contact.getUrlAddresses()).some((row) => fieldMatches(row.url, updated.url)), '更新值没有读回。');
      return '已读回更新值。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"授权通讯录。涉及写入时只使用程序本次创建的样例记录。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「Contact.updateUrlAddress」，使用固定样本 { url: 'https://example.invalid/sample' }。"}</Text>
        <Text>{"2. 核对「执行结果」中的字段匹配，程序将清理临时联系人。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"Contact.updateUrlAddress"}>
        <ActionButton
          label={"Contact.updateUrlAddress"}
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
