import { Platform, Text } from 'react-native';
import * as API from 'expo-contacts';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '拉起系统多选联系人界面；取消返回空数组 []，选择返回含有效 ID 的 Contact 数组（待人工确认界面交互正常）。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS === 'android' || typeof API.Contact.presentAccessPicker !== 'function') {
      throw new CaseConditionError(
        `当前平台（${Platform.OS}）未实现 Contact.presentAccessPicker（iOS 受限通讯录授权选择器 / HarmonyOS 多选联系人适配）。`
      );
    }
    const rows = await API.Contact.presentAccessPicker();
    assertResult(
      Array.isArray(rows) && rows.every((row) => typeof row.id === 'string' && row.id.length > 0),
      '多选选择器返回无效数据。'
    );
    return rows.length
      ? '共选择 ' + rows.length + ' 位联系人（首个 ID：' + rows[0]!.id + '）。'
      : '未选择或已取消（返回空数组 []）。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'HarmonyOS 通过系统多选联系人选择器实现，无需申请通讯录权限。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「Contact.presentAccessPicker」。\n2. 系统联系人多选界面弹出后，选择 1 个或多个联系人（或点击取消）。\n3. 核对「执行结果」中的数量与 ID，并人工确认系统界面交互正常。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'Contact.presentAccessPicker'}>
        <ActionButton
          label={'Contact.presentAccessPicker'}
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
