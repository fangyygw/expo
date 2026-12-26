import { Platform, Text } from 'react-native';
import * as API from 'expo-contacts';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withContact, requireMember, fieldMatches } from '../contactFixtures';

const expected = "该 API 为 Android 平台特有（@platform android）；HarmonyOS 上显示「条件不满足」。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android') throw new CaseConditionError(`扩展别名集合（extraNames）为 Android 平台特有接口，当前平台（${Platform.OS}）不适用（昵称请使用 getNickname / setNickname）。`);
    return withContact(async (contact, name, markDeleted) => {
      requireMember(contact, 'updateExtraName');
      requireMember(contact, 'addExtraName');
      const sample = { name: '样例别名' };
      const id = await contact.addExtraName(sample);
      const item = (await contact.getExtraNames()).find((entry) => entry.id === id);
      assertResult(item && fieldMatches(item.name, sample.name), '新增测试字段未匹配。');
      const updated = { ...item, name: '更新别名' };
      await contact.updateExtraName(updated);
      assertResult((await contact.getExtraNames()).some((row) => fieldMatches(row.name, updated.name)), '更新值没有读回。');
      return '已读回更新值。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"本接口为 Android 平台特有（@platform android），HarmonyOS 上直接判定为「条件不满足」。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「Contact.updateExtraName」，使用固定样本 { name: '样例别名' }。"}</Text>
        <Text>{"2. 核对「执行结果」中的字段匹配，程序将清理临时联系人。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"Contact.updateExtraName"}>
        <ActionButton
          label={"Contact.updateExtraName"}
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
