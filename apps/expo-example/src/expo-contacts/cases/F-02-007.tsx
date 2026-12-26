import { Text } from 'react-native';
import * as API from 'expo-contacts';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withContact } from '../contactFixtures';

const expected = "临时样例可以读回或计入通讯录结果。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withContact(async (contact, name, markDeleted) => {
      if (typeof API.Contact.hasAny !== 'function') {
        const legacy = (API.Contact as unknown as { hasAnyContacts?: () => Promise<boolean> }).hasAnyContacts;
        if (typeof legacy === 'function') {
          const exists = await legacy.call(API.Contact);
          assertResult(exists === true, 'hasAnyContacts() 在已有临时样例时返回 false。');
          throw new CaseConditionError(
            '上游 expo-contacts iOS 原生模块注册的方法名为 Contact.hasAnyContacts 而非 Contact.hasAny；已实测调用 Contact.hasAnyContacts() 返回 true。'
          );
        }
        throw new Error('Contact.hasAny 未导出。');
      }
      assertResult(await API.Contact.hasAny(), '已有临时样例却返回 false。');
      return 'hasAny：true';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"授权通讯录。涉及写入时只使用程序本次创建的样例记录。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「Contact.hasAny」。程序准备所需样例并运行接口。"}</Text>
        <Text>{"2. 在「执行结果」核对读到的样例值及操作结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"Contact.hasAny"}>
        <ActionButton
          label={"Contact.hasAny"}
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
