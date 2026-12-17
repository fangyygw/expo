import { Text } from 'react-native';
import * as API from 'expo-contacts';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withContact } from '../contactFixtures';

const expected = "新建临时联系人触发对照回调。已移除的监听不应再计数。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    let removedCount = 0;
    API.addContactsChangeListener(() => { removedCount++; });
    API.removeAllContactsChangeListeners();

    let count = 0;
    const subscription = API.addContactsChangeListener(() => { count++; });
    try {
      return await withContact(async () => {
        for (let tick = 0; tick < 40 && !count; tick++) await new Promise((resolve) => setTimeout(resolve, 200));
        assertResult(count > 0, '临时联系人写入后无变更事件。');
        assertResult(removedCount === 0, '已经移除的订阅仍有事件。');
    return '对照订阅收到 ' + count + ' 次回调。';
      });
    } finally {
      subscription.remove();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"授权通讯录。涉及写入时只使用程序本次创建的样例记录。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「removeAllContactsChangeListeners」。程序准备所需样例并运行接口。"}</Text>
        <Text>{"2. 在「执行结果」核对读到的样例值及操作结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"removeAllContactsChangeListeners"}>
        <ActionButton
          label={"removeAllContactsChangeListeners"}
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
