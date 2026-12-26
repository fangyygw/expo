import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withContact } from '../contactFixtures';

const expected = 'contact.update() 覆盖写入新字段（公司为「Expo 更新」），并清空未传入的旧部门字段，结束后清理临时联系人。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withContact(async (contact, name) => {
      await contact.setDepartment('更新前部门');
      assertResult((await contact.getDepartment()) === '更新前部门', '准备旧部门字段失败。');
      await contact.update({ givenName: name, company: 'Expo 更新' });
      const company = await contact.getCompany();
      const department = await contact.getDepartment();
      assertResult(company === 'Expo 更新', '新公司字段没有生效：' + String(company));
      assertResult(department === null, '整条覆盖后未清空旧部门字段：' + String(department));
      return '公司：' + company + '，旧部门字段已清空（null）';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'授权通讯录。本用例仅操作程序自动创建的临时联系人，并在结束后删除。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「Contact.update」，程序创建临时联系人并写入初始部门字段，再调用 contact.update() 覆盖写入公司字段。\n2. 在「执行结果」核对公司生效且旧部门字段被清空。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'Contact.update'}>
        <ActionButton
          label={'Contact.update'}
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
