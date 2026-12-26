import { Platform, Text } from 'react-native';
import * as API from 'expo-contacts';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withContact, requireMember, fieldMatches } from '../contactFixtures';

const expected = "该 API 为 iOS 平台特有（@platform ios）；HarmonyOS 上显示「条件不满足」。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'ios') throw new CaseConditionError(`即时消息地址（imAddresses）为 iOS 平台特有接口，当前平台（${Platform.OS}）不适用。`);
    return withContact(async (contact, name, markDeleted) => {
      requireMember(contact, 'updateImAddress');
      requireMember(contact, 'addImAddress');
      const sample = { username: 'expo-demo', service: 'Skype' };
      const id = await contact.addImAddress(sample);
      const item = (await contact.getImAddresses()).find((entry) => entry.id === id);
      assertResult(item && fieldMatches(item.username, sample.username), '新增测试字段未匹配。');
      const updated = { ...item, username: 'expo-changed' };
      await contact.updateImAddress(updated);
      assertResult((await contact.getImAddresses()).some((row) => fieldMatches(row.username, updated.username)), '更新值没有读回。');
      return '已读回更新值。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"本接口为 iOS 平台特有（@platform ios），HarmonyOS 上直接判定为「条件不满足」。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「Contact.updateImAddress」，使用固定样本 { username: 'expo-demo', service: 'Skype' }。"}</Text>
        <Text>{"2. 核对「执行结果」中的字段匹配，程序将清理临时联系人。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"Contact.updateImAddress"}>
        <ActionButton
          label={"Contact.updateImAddress"}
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
