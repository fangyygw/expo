import { Platform, Text } from 'react-native';
import * as API from 'expo-contacts';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withContact, requireMember, fieldMatches, setterSucceeded } from '../contactFixtures';

const expected = "该 API 为 iOS 平台特有（@platform ios）；HarmonyOS 上显示「条件不满足」。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'ios') throw new CaseConditionError(`非公历生日（nonGregorianBirthday）为 iOS 平台特有接口，当前平台（${Platform.OS}）不适用（公历生日请使用 getBirthday / setBirthday）。`);
    return withContact(async (contact, name, markDeleted) => {
      requireMember(contact, 'setNonGregorianBirthday');
      requireMember(contact, 'getNonGregorianBirthday');
      const sample = { calendar: API.NonGregorianCalendar.chinese, month: 4, day: 8 };
      const changed = await contact.setNonGregorianBirthday(sample);
      const actual = await contact.getNonGregorianBirthday();
      assertResult(setterSucceeded(changed) && fieldMatches(actual, sample), '样例字段读回不一致。');
      return JSON.stringify(actual);
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"本接口为 iOS 平台特有（@platform ios），HarmonyOS 上直接判定为「条件不满足」。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「Contact.setNonGregorianBirthday」，程序创建联系人并准备字段样本 { calendar: API.NonGregorianCalendar.chinese, month: 4, day: 8 }。"}</Text>
        <Text>{"2. 在「执行结果」核对读回。程序结束后清理临时记录。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"Contact.setNonGregorianBirthday"}>
        <ActionButton
          label={"Contact.setNonGregorianBirthday"}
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
