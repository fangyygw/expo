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
      requireMember(contact, 'updateDate');
      requireMember(contact, 'addDate');
      const sample = { date: { year: 2000, month: 3, day: 4 } };
      const id = await contact.addDate(sample);
      const item = (await contact.getDates()).find((entry) => entry.id === id);
      assertResult(item && fieldMatches(item.date, sample.date), '新增测试字段未匹配。');
      const updated = { ...item, date: { year: 2001, month: 3, day: 4 } };
      await contact.updateDate(updated);
      assertResult((await contact.getDates()).some((row) => fieldMatches(row.date, updated.date)), '更新值没有读回。');
      return '已读回更新值。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"授权通讯录。涉及写入时只使用程序本次创建的样例记录。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「Contact.updateDate」，使用固定样本 { date: { year: 2000, month: 3, day: 4 } }。"}</Text>
        <Text>{"2. 核对「执行结果」中的字段匹配，程序将清理临时联系人。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"Contact.updateDate"}>
        <ActionButton
          label={"Contact.updateDate"}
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
