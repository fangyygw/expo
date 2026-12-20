import { Text } from 'react-native';
import * as API from 'expo-contacts';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '拉起系统单选联系人界面；取消返回 null，选择联系人返回带有效 ID 的 Contact 对象（待人工确认界面交互正常）。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const row = await API.Contact.presentPicker();
    assertResult(row === null || (typeof row.id === 'string' && row.id.length > 0), '选择器返回无效 ID。');
    if (row === null) {
      return '用户已取消选择（返回 null）。';
    }
    const fullName = await row.getFullName();
    return '已选择联系人：id=' + row.id + (fullName ? '，name=' + fullName : '');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'HarmonyOS 上系统联系人选择器（selectContacts）面向所有应用开放，无需申请通讯录权限。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「Contact.presentPicker」。\n2. 系统联系人单选界面弹出后，任选 1 位联系人或点击取消。\n3. 核对「执行结果」中的返回值并人工确认系统界面交互正常。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'Contact.presentPicker'}>
        <ActionButton
          label={'Contact.presentPicker'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} manual={true} ready={state.phase === 'success'} />
      </Panel>
    </>
  );
}
