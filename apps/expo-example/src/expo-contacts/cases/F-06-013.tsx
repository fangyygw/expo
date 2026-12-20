import { Text } from 'react-native';
import * as API from 'expo-contacts';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireIosContacts, withGroup, withContact } from '../contactFixtures';

const expected = "该 API 为 iOS 平台特有（@platform ios）；HarmonyOS 上显示「条件不满足」（iOS 上：临时分组修改结果可直接读回，结束后清理临时记录。）。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireIosContacts();
    return withGroup(async (group, name, markDeleted) => {
      return withContact(async (contact) => {
        await group.addContact(contact);
        assertResult((await group.getContacts()).some((row) => row.id === contact.id), '临时联系人未加入分组。');
        await group.removeContact(contact);
        assertResult(!(await group.getContacts()).some((row) => row.id === contact.id), '移除后成员仍在组内。');
        return '临时分组成员检查通过。';
      });
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"本接口为 iOS 平台特有（@platform ios，Container / Group 仅 iOS 支持），HarmonyOS 上无需授权，直接判定为「条件不满足」。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「Group.removeContact」。程序准备所需样例并运行接口。"}</Text>
        <Text>{"2. 在「执行结果」核对读到的样例值及操作结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"Group.removeContact"}>
        <ActionButton
          label={"Group.removeContact"}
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
