import { Text } from 'react-native';
import * as API from 'expo-contacts';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireIosContacts, readDefaultContainer } from '../contactFixtures';

const expected = "返回可用的账户数据或成员列表。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireIosContacts();
    const container = await readDefaultContainer();
    const result = await container.getContacts();
    assertResult(Array.isArray(result) && result.every((item) => item.id), '账户结果格式错误。');
    return Array.isArray(result) ? '成员数：' + result.length : '取到可读结果。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"授权通讯录。涉及写入时只使用程序本次创建的样例记录。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「Container.getContacts」。程序准备所需样例并运行接口。"}</Text>
        <Text>{"2. 在「执行结果」核对读到的样例值及操作结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"Container.getContacts"}>
        <ActionButton
          label={"Container.getContacts"}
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
