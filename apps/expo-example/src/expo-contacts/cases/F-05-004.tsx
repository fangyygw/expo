import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withContact, requireMember } from '../contactFixtures';

const expected = '拉起系统联系人编辑界面；取消返回 false，保存返回 true，测试结束后自动删除临时联系人（待人工确认界面展示正常）。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withContact(async (contact) => {
      requireMember(contact, 'editWithForm');
      const saved = await contact.editWithForm();
      assertResult(typeof saved === 'boolean', '编辑表单未返回布尔值。');
      return saved
        ? '系统编辑界面返回 saved=true，临时联系人已在结束后自动清理。'
        : '系统编辑界面已拉起并由用户取消（saved=false），临时联系人已在结束后自动清理。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'授予通讯录权限。程序先创建临时联系人，再拉起系统编辑界面，结束后自动删除临时联系人。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「Contact.editWithForm」。\n2. 观察系统是否弹出联系人编辑/保存界面，点击取消（或保存返回）。\n3. 在「执行结果」确认返回布尔值并人工核对系统界面展示正常。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'Contact.editWithForm'}>
        <ActionButton
          label={'Contact.editWithForm'}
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
