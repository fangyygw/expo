import { Text } from 'react-native';
import * as API from 'expo-contacts';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '拉起系统新建联系人界面并预填「Expo 表单测试」；取消返回 false，保存返回 true（待人工确认界面与预填内容）。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const saved = await API.Contact.presentCreateForm({ givenName: 'Expo 表单测试' });
    assertResult(typeof saved === 'boolean', '新建联系人表单未返回布尔值。');
    return saved
      ? '系统新建联系人界面返回 saved=true（若误保存测试联系人，请在系统通讯录手动删除）。'
      : '系统新建联系人界面已拉起并由用户取消（saved=false）。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'iOS / Android / HarmonyOS 拉起系统新建联系人界面（HarmonyOS 使用 Contacts Kit addContactViaUI），无需额外通讯录读取权限。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「Contact.presentCreateForm」。\n2. 观察系统是否拉起新建联系人表单且预填「Expo 表单测试」，建议点击取消避免写入测试数据。\n3. 核对「执行结果」返回值并人工确认界面显示正常。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'Contact.presentCreateForm'}>
        <ActionButton
          label={'Contact.presentCreateForm'}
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
