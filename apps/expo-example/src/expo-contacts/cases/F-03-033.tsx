import { Platform, Text } from 'react-native';
import * as API from 'expo-contacts';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withContact, requireMember, fieldMatches, setterSucceeded } from '../contactFixtures';

const expected = "该 API 为 Android 平台特有（@platform android）；HarmonyOS 上显示「条件不满足」。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android') throw new CaseConditionError(`联系人收藏（isFavourite）为 Android 平台特有接口，当前平台（${Platform.OS}）不适用。`);
    return withContact(async (contact, name, markDeleted) => {
      requireMember(contact, 'setIsFavourite');
      requireMember(contact, 'getIsFavourite');
      const sample = true;
      const changed = await contact.setIsFavourite(sample);
      const actual = await contact.getIsFavourite();
      assertResult(setterSucceeded(changed) && fieldMatches(actual, sample), '样例字段读回不一致。');
      return JSON.stringify(actual);
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"本接口为 Android 平台特有（@platform android），HarmonyOS 上直接判定为「条件不满足」。"}</Text>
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
