import { Platform, Text } from 'react-native';
import * as API from 'expo-contacts';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withContact, requireMember, fieldMatches } from '../contactFixtures';

const expected = "临时联系人的字段与本次写入的样本一致。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android') throw new CaseConditionError('联系人收藏仅 Android 可用。');
    return withContact(async (contact, name, markDeleted) => {
      requireMember(contact, 'setIsFavourite');
      requireMember(contact, 'getIsFavourite');
      const sample = true;
      const changed = await contact.setIsFavourite(sample);
      const actual = await contact.getIsFavourite();
      assertResult(changed && fieldMatches(actual, sample), '样例字段读回不一致。');
      return JSON.stringify(actual);
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"授权通讯录。涉及写入时只使用程序本次创建的样例记录。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「Contact.getIsFavourite」，程序创建联系人并准备字段样本 true。"}</Text>
        <Text>{"2. 在「执行结果」核对读回。程序结束后清理临时记录。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"Contact.getIsFavourite"}>
        <ActionButton
          label={"Contact.getIsFavourite"}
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
