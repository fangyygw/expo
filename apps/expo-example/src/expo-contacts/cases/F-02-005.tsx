import { Text } from 'react-native';
import * as API from 'expo-contacts';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withContact } from '../contactFixtures';

const expected = "临时样例可以读回或计入通讯录结果。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withContact(async (contact, name, markDeleted) => {
      const rows = await API.Contact.getAllDetails([API.ContactField.GIVEN_NAME], { name, limit: 5 });
      assertResult(rows.some((row) => row.id === contact.id && row.givenName === name), '字段投影或名称匹配错误。');
      return '读回给定姓名。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"授权通讯录。涉及写入时只使用程序本次创建的样例记录。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「Contact.getAllDetails」。程序准备所需样例并运行接口。"}</Text>
        <Text>{"2. 在「执行结果」核对读到的样例值及操作结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"Contact.getAllDetails"}>
        <ActionButton
          label={"Contact.getAllDetails"}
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
