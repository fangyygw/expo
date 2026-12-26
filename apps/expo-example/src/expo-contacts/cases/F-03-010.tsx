import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withContact, requireMember, fieldMatches, setterSucceeded, requireHarmonyUnsupported } from '../contactFixtures';

const expected = 'iOS/Android 写入并读回部门名称；HarmonyOS 上 Contacts Kit 不支持 department 字段，返回「条件不满足」。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    requireHarmonyUnsupported(
      'HarmonyOS Contacts Kit 的 Organization 模型仅支持单位名称（company）和职位（jobTitle），系统不支持部门（department）字段。'
    );
    return withContact(async (contact) => {
      requireMember(contact, 'setDepartment');
      requireMember(contact, 'getDepartment');
      const sample = '示例部门';
      const changed = await contact.setDepartment(sample);
      const actual = await contact.getDepartment();
      assertResult(setterSucceeded(changed) && fieldMatches(actual, sample), '样例字段读回不一致。');
      return JSON.stringify(actual);
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'HarmonyOS Contacts Kit 的 Organization 仅含 name/title，不含 department 字段，本用例在 HarmonyOS 上应报告「条件不满足」。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「Contact.setDepartment」。\n2. 在「执行结果」确认 HarmonyOS 显示「条件不满足」及系统限制说明（iOS/Android 上会写入并回读「示例部门」）。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'Contact.setDepartment'}>
        <ActionButton
          label={'Contact.setDepartment'}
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
